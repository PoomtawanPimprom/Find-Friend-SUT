// The models are stubbed, so these tests need no database: npm test
process.env.KEY = 'test-secret';

const { test, before, after, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/user');
const Friend = require('../models/friend');
const Event = require('../models/event');
const Comment = require('../models/comment');
const Participant = require('../models/participant');
const nextSequentialId = require('../utils/nextSequentialId');

const ME = String(new mongoose.Types.ObjectId());
const OTHER = String(new mongoose.Types.ObjectId());
const ITEM = String(new mongoose.Types.ObjectId());

let server;
let baseUrl;

before(async () => {
    server = app.listen(0);
    await new Promise(resolve => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
afterEach(() => mock.restoreAll());

const call = async (method, path, { body, userId = ME } = {}) => {
    const headers = { 'Content-Type': 'application/json' };
    if (userId) headers.Authorization = `Bearer ${jwt.sign({ _id: userId }, process.env.KEY)}`;
    const response = await fetch(baseUrl + path, { method, headers, body: body && JSON.stringify(body) });
    const text = await response.text();
    return { status: response.status, body: text && JSON.parse(text) };
};

/** Stands in for a mongoose query: chainable, and resolves to `result`. */
const query = (result) => {
    const chain = { exec: async () => result };
    for (const step of ['populate', 'select', 'sort', 'collation', 'lean']) chain[step] = () => chain;
    chain.then = (...args) => Promise.resolve(result).then(...args);
    return chain;
};
const stub = (model, method, result) => mock.method(model, method, () => query(result));

const PROTECTED_ROUTES = [
    ['GET', '/user'], ['GET', `/user/userData/${ME}`], ['GET', `/user/friend/${ME}`],
    ['PUT', `/user/${ME}`], ['POST', '/user/addFriend'],
    ['GET', `/friend/${ITEM}`], ['GET', `/friend/imfor/${ME}`], ['GET', `/friend/accepted/${ME}`],
    ['GET', `/friend/pending/${ME}`], ['GET', `/friend/all/${ME}`],
    ['PUT', '/friend/updateFriendAccepted'], ['DELETE', `/friend/deleteFriend/${ME}/${OTHER}`],
    ['PUT', `/event/${ITEM}`], ['DELETE', `/event/${ITEM}`], ['GET', `/participant/event/${ITEM}`],
    ['GET', '/participant/joined'], ['GET', `/friend/sent/${ME}`],
    ['PUT', `/comment/edit/${ITEM}`], ['DELETE', `/comment/${ITEM}`],
];
for (const [method, path] of PROTECTED_ROUTES) {
    test(`${method} ${path.replace(/[0-9a-f]{24}/g, ':id')} needs a token`, async () => {
        assert.equal((await call(method, path, { userId: null })).status, 401);
    });
}

const FORBIDDEN_FOR_OTHERS = [
    ['PUT', `/user/${OTHER}`, { user: { name: 'x' } }],
    ['POST', '/user/addFriend', { userId1: ME, userId2: OTHER }],
    ['GET', `/friend/imfor/${OTHER}`], ['GET', `/friend/accepted/${OTHER}`],
    ['GET', `/friend/pending/${OTHER}`], ['GET', `/friend/all/${OTHER}`], ['GET', `/friend/sent/${OTHER}`],
    ['PUT', '/friend/updateFriendAccepted', { userId1: OTHER, userId2: ME }],
    ['DELETE', `/friend/deleteFriend/${OTHER}/${ITEM}`],
    ['POST', '/participant', { member: OTHER, eventId: ITEM }],
    ['DELETE', `/participant?member=${OTHER}&eventId=${ITEM}`],
    ['DELETE', `/participant?member[$ne]=${ITEM}&eventId=${ITEM}`],
];
for (const [method, path, body] of FORBIDDEN_FOR_OTHERS) {
    test(`${method} ${path.replace(/[0-9a-f]{24}/g, ':id')} rejects acting as another user`, async () => {
        assert.equal((await call(method, path, { body })).status, 403);
    });
}

for (const [name, model, path, ownerField, updateOk] of [
    ['event', Event, `/event/${ITEM}`, 'creator', 200],
    ['comment', Comment, `/comment/${ITEM}`, 'userId', 201],
]) {
    const editPath = name === 'comment' ? `/comment/edit/${ITEM}` : path;

    test(`${name}: only its owner can edit or delete it`, async () => {
        stub(model, 'findById', { [ownerField]: OTHER, replies: [] });
        const update = stub(model, 'findByIdAndUpdate', {});
        const remove = stub(model, 'findByIdAndDelete', {});
        const removeReplies = stub(model, 'deleteMany', {});
        assert.equal((await call('PUT', editPath, { body: { comment: 'x' } })).status, 403);
        assert.equal((await call('DELETE', path)).status, 403);
        for (const method of [update, remove, removeReplies]) assert.equal(method.mock.callCount(), 0);
    });

    test(`${name}: the owner can edit and delete it`, async () => {
        stub(model, 'findById', { [ownerField]: new mongoose.Types.ObjectId(ME), replies: [] });
        const update = stub(model, 'findByIdAndUpdate', { ok: true });
        const remove = stub(model, 'findByIdAndDelete', {});
        stub(Comment, 'find', []);
        stub(Comment, 'updateMany', {});
        stub(Comment, 'deleteMany', {});
        stub(Participant, 'deleteMany', {});
        assert.equal((await call('PUT', editPath, { body: { comment: 'x', creator: OTHER } })).status, updateOk);
        assert.equal((await call('DELETE', path)).status, 200);
        assert.equal(remove.mock.callCount(), 1);
        const change = update.mock.calls[0].arguments[1];
        assert.equal((change.$set ?? change).creator, undefined);
    });

    test(`${name}: answers 404 when it does not exist`, async () => {
        stub(model, 'findById', null);
        assert.equal((await call('PUT', editPath, { body: {} })).status, 404);
        assert.equal((await call('DELETE', path)).status, 404);
    });
}

test('new events and comments belong to the token user, whatever the body says', async () => {
    stub(Event, 'findOne', null);
    mock.method(Event.prototype, 'save', async () => {});
    mock.method(Comment.prototype, 'save', async function () { return this; });
    stub(Comment, 'findByIdAndUpdate', { _id: ITEM });
    stub(Comment, 'exists', { _id: ITEM });
    stub(Event, 'exists', { _id: ITEM });

    const event = await call('POST', '/event', { body: { name: 'x', creator: OTHER } });
    assert.deepEqual([event.status, event.body.creator], [201, ME]);
    const comment = await call('POST', '/comment', { body: { comment: 'x', object_userId: OTHER } });
    assert.deepEqual([comment.status, comment.body.userId], [201, ME]);
    const reply = await call('POST', '/comment/reply', { body: { comment: 'x', object_userId: OTHER } });
    assert.deepEqual([reply.status, reply.body.newComment.userId], [201, ME]);
});

test('users can still manage their own profile, friends and participation', async () => {
    stub(User, 'findByIdAndUpdate', { name: 'x' });
    stub(User, 'findById', { _id: ME });
    stub(Friend, 'findOne', null);
    stub(Friend, 'find', [{}]);
    stub(Friend, 'findOneAndUpdate', {});
    stub(Friend, 'deleteMany', { deletedCount: 1 });
    stub(Event, 'findById', { _id: ITEM, date_time: new Date(Date.now() + 60_000) });
    stub(Participant, 'findOne', null);
    stub(Participant, 'findOneAndUpdate', {});
    stub(Participant, 'deleteMany', { deletedCount: 1 });
    mock.method(Friend.prototype, 'save', async () => {});

    const requests = [
        [201, 'PUT', `/user/${ME}`, { user: { name: 'x' } }],
        [201, 'POST', '/user/addFriend', { userId1: OTHER, userId2: ME }],
        [200, 'GET', `/friend/accepted/${ME}`],
        [200, 'GET', `/friend/pending/${ME}`],
        [200, 'PUT', '/friend/updateFriendAccepted', { userId1: ME, userId2: OTHER }],
        [200, 'DELETE', `/friend/deleteFriend/${ME}/${OTHER}`],
        [200, 'DELETE', `/friend/deleteFriend/${OTHER}/${ME}`],
        [201, 'POST', '/participant', { member: ME, eventId: ITEM, status: 'x' }],
        [200, 'DELETE', `/participant?member=${ME}&eventId=${ITEM}`],
    ];
    for (const [status, method, path, body] of requests) {
        assert.equal((await call(method, path, { body })).status, status, `${method} ${path}`);
    }
});

test('queries leave the password hash out by default', () => {
    assert.equal(User.schema.path('password').options.select, false);
});

test('signing in returns neither the hash nor a token containing it', async () => {
    const password = await bcrypt.hash('secret', 4);
    stub(User, 'findOne', { _id: ME, userId: 1, username: 'me', password });

    const { status, body } = await call('POST', '/signin', { body: { username: 'me', password: 'secret' }, userId: null });
    assert.equal(status, 200);
    assert.equal(body.state, true);
    assert.deepEqual(body.result, { _id: ME, userId: 1, username: 'me' });
    const { _id, password: hashInToken } = jwt.verify(body.token, process.env.KEY);
    assert.deepEqual([_id, hashInToken], [ME, undefined]);

    const wrong = await call('POST', '/signin', { body: { username: 'me', password: 'nope' }, userId: null });
    assert.deepEqual(wrong.body, { state: false });
});

test('query operators in a request are not run', async () => {
    const lookup = mock.method(User.collection, 'findOne', async () => ({ _id: ME, username: 'me', password: 'x' }));
    const signin = await call('POST', '/signin', { body: { username: { $ne: '' }, password: 'x' }, userId: null });
    assert.equal(signin.status, 404);
    assert.equal(lookup.mock.callCount(), 0);

    const participants = mock.method(Participant.collection, 'findOne', async () => null);
    assert.equal((await call('GET', `/participant?member[$ne]=${ME}&eventId=${ITEM}`)).status, 500);
    assert.equal(participants.mock.callCount(), 0);
});

test('deleting a comment still deletes its replies', async () => {
    const reply = new mongoose.Types.ObjectId();
    stub(Comment, 'findById', { userId: ME, replies: [reply] });
    stub(Comment, 'findByIdAndDelete', {});
    const removeFromParent = stub(Comment, 'updateMany', {});
    const removeReplies = mock.method(Comment.collection, 'deleteMany', async () => ({ deletedCount: 1 }));
    assert.equal((await call('DELETE', `/comment/${ITEM}`)).status, 200);
    assert.deepEqual(removeReplies.mock.calls[0].arguments[0]._id.$in, [reply]);
    assert.deepEqual(removeFromParent.mock.calls[0].arguments, [{ replies: ITEM }, { $pull: { replies: ITEM } }]);
});

test('only users themselves see their email address', async () => {
    const lookup = mock.method(User.collection, 'findOne', async () => ({ _id: new mongoose.Types.ObjectId(ME) }));
    const hidesEmail = () => lookup.mock.calls.at(-1).arguments[1].projection.email === 0;
    for (const path of ['/user/userData/', '/user/friend/']) {
        assert.equal((await call('GET', path + ME)).status, 200);
        assert.equal(hidesEmail(), false, `own ${path}`);
        assert.equal((await call('GET', path + OTHER)).status, 200);
        assert.equal(hidesEmail(), true, `other ${path}`);
    }
});

test('users cannot befriend themselves, however the id is written', async () => {
    stub(User, 'findById', { _id: ME });
    stub(Friend, 'findOne', null);
    const save = mock.method(Friend.prototype, 'save', async () => {});
    for (const userId1 of [ME, ME.toUpperCase(), [ME]]) {
        assert.equal((await call('POST', '/user/addFriend', { body: { userId1, userId2: ME } })).status, 400);
    }
    assert.equal(save.mock.callCount(), 0);
});

test('sent friend requests are the unanswered ones of the user, and may be none', async () => {
    const find = stub(Friend, 'find', []);
    const { status, body } = await call('GET', `/friend/sent/${ME}`);
    assert.deepEqual([status, body], [200, []]);
    assert.deepEqual(find.mock.calls[0].arguments[0], { userId2: ME, status: 'pending' });
});

test('taking back a friend request leaves a friendship alone', async () => {
    const remove = stub(Friend, 'deleteMany', { deletedCount: 0 });
    assert.equal((await call('DELETE', `/friend/deleteFriend/${ME}/${OTHER}?status=pending`)).status, 404);
    assert.deepEqual(remove.mock.calls[0].arguments[0], { ...Friend.betweenUsers(ME, OTHER), status: 'pending' });
});

test('joining twice keeps one participant, and leaving removes every duplicate', async () => {
    stub(Participant, 'findOne', { participantId: 4 });
    stub(Event, 'findById', { _id: ITEM, date_time: new Date(Date.now() + 60_000) });
    const join = stub(Participant, 'findOneAndUpdate', {});
    await call('POST', '/participant', { body: { member: ME, eventId: ITEM, status: 'เข้าร่วม' } });
    assert.deepEqual(join.mock.calls[0].arguments, [
        { member: ME, eventId: ITEM },
        { $set: { status: 'เข้าร่วม' }, $setOnInsert: { participantId: 5 } },
        { new: true, upsert: true },
    ]);

    const leave = stub(Participant, 'deleteMany', { deletedCount: 0 });
    assert.equal((await call('DELETE', `/participant?member=${ME}&eventId=${ITEM}`)).status, 404);
    assert.deepEqual(leave.mock.calls[0].arguments[0], { member: ME, eventId: ITEM });
});

test('who joined which event holds nothing but the two ids', async () => {
    const find = mock.method(Participant.collection, 'find', () => ({ toArray: async () => [] }));
    assert.equal((await call('GET', '/participant/joined')).status, 200);
    assert.deepEqual(find.mock.calls[0].arguments[1].projection, { member: 1, eventId: 1, _id: 0 });
});

test('the participants of an event show only their name', async () => {
    const member = { _id: ME, name: 'x' };
    // Older data can hold the same person twice
    const find = stub(Participant, 'find', [{ member }, { member: null }, { member }]);
    const { status, body } = await call('GET', `/participant/event/${ITEM}`);
    assert.deepEqual([status, body], [200, [{ _id: ME, name: 'x' }]]);
    assert.equal(find.mock.calls[0].arguments[0].eventId, ITEM);
});

test('lists leave out the pictures, which have their own address', async () => {
    const documents = () => ({ toArray: async () => [] });
    const events = mock.method(Event.collection, 'find', documents);
    const users = mock.method(User.collection, 'find', documents);
    assert.equal((await call('GET', '/event')).status, 200);
    assert.equal((await call('GET', '/user')).status, 200);
    assert.deepEqual(events.mock.calls[0].arguments[1].projection, { image: 0 });
    assert.deepEqual(users.mock.calls[0].arguments[1].projection, { email: 0, image: 0, password: 0 });

    stub(User, 'findById', { image: 'data:image/png;base64,x' });
    const picture = await call('GET', `/user/image/${OTHER}`);
    assert.deepEqual([picture.status, picture.body], [200, { image: 'data:image/png;base64,x' }]);
    assert.equal((await call('GET', `/user/image/${OTHER}`, { userId: null })).status, 401);
});

test('nobody joins an event that is gone or has started', async () => {
    const join = stub(Participant, 'findOneAndUpdate', {});
    const body = { member: ME, eventId: ITEM, status: 'เข้าร่วม' };
    stub(Event, 'findById', null);
    assert.equal((await call('POST', '/participant', { body })).status, 404);
    stub(Event, 'findById', { _id: ITEM, date_time: new Date(Date.now() - 60_000) });
    assert.equal((await call('POST', '/participant', { body })).status, 409);
    assert.equal(join.mock.callCount(), 0);
});

test('nobody comments on an event or a comment that is gone', async () => {
    const save = mock.method(Comment.prototype, 'save', async () => {});
    stub(Event, 'exists', null);
    stub(Comment, 'exists', null);
    assert.equal((await call('POST', '/comment', { body: { comment: 'x', event_objectId: ITEM } })).status, 404);
    assert.equal((await call('POST', '/comment/reply', { body: { comment: 'x', objParentComment: ITEM } })).status, 404);
    assert.equal(save.mock.callCount(), 0);
});

test('deleting an event deletes its participants, comments and replies', async () => {
    const [reply, lateReply, comment] = Array.from({ length: 3 }, () => new mongoose.Types.ObjectId());
    stub(Event, 'findById', { _id: ITEM, creator: ME });
    const remove = stub(Event, 'findByIdAndDelete', {});
    const find = stub(Comment, 'find', [{ _id: comment, replies: [reply] }]);
    // Someone replied after the comments were looked up
    const removeComment = stub(Comment, 'findByIdAndDelete', { _id: comment, replies: [reply, lateReply] });
    const failing = mock.method(Participant, 'deleteMany', async () => { throw new Error('no database'); });
    stub(Comment, 'deleteMany', {});
    assert.equal((await call('DELETE', `/event/${ITEM}`)).status, 400);
    assert.equal(remove.mock.callCount(), 0);
    failing.mock.restore();

    const participants = stub(Participant, 'deleteMany', {});
    const comments = stub(Comment, 'deleteMany', {});
    assert.equal((await call('DELETE', `/event/${ITEM}`)).status, 200);
    assert.deepEqual(participants.mock.calls[0].arguments[0], { eventId: ITEM });
    assert.deepEqual(comments.mock.calls[0].arguments[0]._id.$in, [reply]);
    assert.deepEqual(find.mock.calls[0].arguments[0], { eventObjId: ITEM });
    assert.deepEqual(removeComment.mock.calls.at(-1).arguments[0], comment);
    assert.deepEqual(comments.mock.calls[1].arguments[0]._id.$in, [reply, lateReply]);
});

test('incomplete or oversized events and comments are refused', async () => {
    const event = { name: 'x', location: 'x', description: 'x', date_time: '2030-01-01T10:00:00Z', image: '' };
    const problems = (details) => Object.keys(new Event({ ...event, ...details }).validateSync()?.errors ?? {});
    assert.deepEqual(problems({}), []);
    assert.deepEqual(problems({ name: '  ' }), ['name']);
    assert.deepEqual(problems({ date_time: 'soon' }), ['date_time']);
    assert.deepEqual(problems({ description: 'x'.repeat(201) }), ['description']);
    assert.deepEqual(problems({ image: 'javascript:alert(1)' }), ['image']);
    assert.ok(new Comment({ comment: '   ' }).validateSync());
    assert.ok(new Comment({ comment: 'x'.repeat(101) }).validateSync());

    const latest = mock.method(Event.collection, 'findOne', async () => ({ eventId: '10' }));
    const insert = mock.method(Event.collection, 'insertOne', async () => ({}));
    assert.equal((await call('POST', '/event', { body: { name: 'x' } })).status, 400);
    assert.equal(insert.mock.callCount(), 0);
    const created = await call('POST', '/event', { body: event });
    assert.deepEqual([created.status, created.body.eventId], [201, '11']);
    assert.equal(latest.mock.calls[0].arguments[1].collation.numericOrdering, true);
});

test('signing up checks the details and survives two people at the same moment', async () => {
    const details = { username: 'me', email: 'me@example.com', password: 'long enough' };
    const signUp = (changes) => call('POST', '/signup', { body: { ...details, ...changes }, userId: null });
    stub(User, 'findOne', null);
    const error = (field) => Object.assign(new Error('E11000'), { code: 11000, keyPattern: { [field]: 1 } });
    let failures = [error('userId')];
    const save = mock.method(User.prototype, 'save', async () => { if (failures.length) throw failures.shift(); });

    for (const wrong of [{ password: 'short' }, { password: undefined }, { username: ' ' }, { email: 'me' }]) {
        assert.equal((await signUp(wrong)).status, 400);
    }
    assert.equal(save.mock.callCount(), 0);
    assert.equal((await signUp()).status, 200);
    assert.equal(save.mock.callCount(), 2);

    failures = [error('email')];
    const taken = await signUp();
    assert.deepEqual([taken.status, taken.body.message], [400, 'ชื่อผู้ใช้หรืออีเมลถูกใช้งานแล้ว']);

    failures = Array.from({ length: 5 }, () => error('userId'));
    assert.equal((await signUp()).status, 503);
    assert.equal((await signUp({ password: 'ก'.repeat(24) })).status, 200);
    assert.equal((await signUp({ password: 'ก'.repeat(25) })).status, 400);
});

test('guessing a password stops after ten failures, for that user only', async () => {
    const password = await bcrypt.hash('secret', 4);
    stub(User, 'findOne', { _id: ME, userId: 1, username: 'x', password });
    const signIn = async (username, guess) =>
        (await call('POST', '/signin', { body: { username, password: guess }, userId: null })).status;
    for (let i = 0; i < 10; i++) assert.equal(await signIn('victim', 'nope'), 200);
    assert.equal(await signIn('victim', 'secret'), 429);
    assert.equal(await signIn('someone else', 'secret'), 200);
});

test('guessing does not get further with many requests at once or a username that is not text', async () => {
    const password = await bcrypt.hash('secret', 4);
    const lookup = mock.method(User.collection, 'findOne', async () => ({ _id: ME, userId: 1, username: 'x', password }));
    const signIn = async (username, guess = 'nope') =>
        (await call('POST', '/signin', { body: { username, password: guess }, userId: null })).status;

    const statuses = await Promise.all(Array.from({ length: 40 }, () => signIn('crowd')));
    assert.equal(statuses.filter(status => status === 200).length, 10);
    assert.equal(statuses.filter(status => status === 429).length, 30);
    assert.equal(lookup.mock.callCount(), 10);

    // Mongoose would look for the user "crowd"
    assert.equal(await signIn({ _id: 'crowd', n: 1 }, 'secret'), 404);
    for (const username of [123, ['crowd'], null, undefined]) assert.equal(await signIn(username), 404);
    assert.equal(lookup.mock.callCount(), 10);
});

test('only wrong passwords count as guessing', async () => {
    const password = await bcrypt.hash('secret', 4);
    const signIn = async (guess) =>
        (await call('POST', '/signin', { body: { username: 'careless', password: guess }, userId: null })).status;
    let findUser = async () => null;
    mock.method(User.collection, 'findOne', () => findUser());
    for (let i = 0; i < 12; i++) assert.equal(await signIn('nope'), 404);
    findUser = async () => { throw new Error('no database'); };
    for (let i = 0; i < 12; i++) assert.equal(await signIn('nope'), 500);
    findUser = async () => ({ _id: ME, userId: 1, username: 'careless', password });
    for (let i = 0; i < 9; i++) assert.equal(await signIn('nope'), 200);
    assert.equal(await signIn('secret'), 200);
    // Signing in starts the count again
    for (let i = 0; i < 10; i++) assert.equal(await signIn('nope'), 200);
    assert.equal(await signIn('secret'), 429);
});

test('a comment is not kept when its event is deleted at the same moment', async () => {
    let checks = 0;
    // There when the request starts, gone once the comment is saved
    mock.method(Event, 'exists', async () => ++checks === 1 ? { _id: ITEM } : null);
    const save = mock.method(Comment.prototype, 'save', async function () { return this; });
    stub(Comment, 'deleteMany', {});
    const remove = stub(Comment, 'findByIdAndDelete', {});
    assert.equal((await call('POST', '/comment', { body: { comment: 'x', event_objectId: ITEM } })).status, 404);
    assert.equal(save.mock.callCount(), 1);
    assert.deepEqual(remove.mock.calls.map(({ arguments: [id] }) => id), [save.mock.calls[0].this._id]);
});

test('a comment that is saved is not reported as failed when the event cannot be checked again', async () => {
    let checks = 0;
    mock.method(Event, 'exists', async () => {
        if (++checks > 1) throw new Error('no database');
        return { _id: ITEM };
    });
    mock.method(console, 'error', () => {});
    mock.method(Comment.prototype, 'save', async function () { return this; });
    const remove = stub(Comment, 'findByIdAndDelete', {});
    const { status, body } = await call('POST', '/comment', { body: { comment: 'x', event_objectId: ITEM } });
    assert.equal(status, 201);
    assert.equal(body.comment, 'x');
    assert.equal(checks, 2);
    assert.equal(remove.mock.callCount(), 0);
});

test('a comment belongs to its event however the id was written', async () => {
    const _id = new mongoose.Types.ObjectId('66f258d181419b72101b11ab');
    stub(Event, 'exists', { _id });
    mock.method(Comment.prototype, 'save', async function () { return this; });
    const body = { comment: 'x', event_objectId: String(_id).toUpperCase() };
    assert.equal((await call('POST', '/comment', { body })).body.eventObjId, String(_id));
    const find = stub(Comment, 'find', []);
    assert.equal((await call('GET', `/comment/${body.event_objectId}`)).status, 200);
    assert.deepEqual(find.mock.calls[0].arguments[0], { eventObjId: String(_id) });
});

test('a reply is not kept when its comment is deleted at the same moment', async () => {
    stub(Comment, 'exists', { _id: ITEM });
    mock.method(Comment.prototype, 'save', async function () { return this; });
    stub(Comment, 'findByIdAndUpdate', null);
    const remove = stub(Comment, 'findByIdAndDelete', {});
    assert.equal((await call('POST', '/comment/reply', { body: { comment: 'x', objParentComment: ITEM } })).status, 404);
    assert.equal(remove.mock.callCount(), 1);
});

test('the highest number is looked up with the index, the highest text by its number', async () => {
    const users = mock.method(User.collection, 'findOne', async () => ({ userId: 9 }));
    assert.equal(await nextSequentialId(User, 'userId'), 10);
    assert.equal(users.mock.calls[0].arguments[1].collation, undefined);
    const events = mock.method(Event.collection, 'findOne', async () => ({ eventId: '10' }));
    assert.equal(await nextSequentialId(Event, 'eventId'), 11);
    assert.equal(events.mock.calls[0].arguments[1].collation.numericOrdering, true);
});

test('an email address that is taken is told apart from other problems', async () => {
    mock.method(User, 'findByIdAndUpdate', async () => { throw Object.assign(new Error('E11000'), { code: 11000 }); });
    assert.equal((await call('PUT', `/user/${ME}`, { body: { user: { email: 'taken@example.com' } } })).status, 409);
    assert.equal((await call('PUT', `/user/${ME}`, { body: {} })).status, 400);
});
