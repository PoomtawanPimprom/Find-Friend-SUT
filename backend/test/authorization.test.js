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
    const chain = { populate: () => chain, select: () => chain, sort: () => chain, exec: async () => result };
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
        stub(model, 'deleteMany', {});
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
    stub(Comment, 'findByIdAndUpdate', {});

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
    stub(Friend, 'findOneAndDelete', {});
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
    const removeReplies = mock.method(Comment.collection, 'deleteMany', async () => ({ deletedCount: 1 }));
    assert.equal((await call('DELETE', `/comment/${ITEM}`)).status, 200);
    assert.deepEqual(removeReplies.mock.calls[0].arguments[0]._id.$in, [reply]);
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
    const remove = stub(Friend, 'findOneAndDelete', null);
    assert.equal((await call('DELETE', `/friend/deleteFriend/${ME}/${OTHER}?status=pending`)).status, 404);
    assert.deepEqual(remove.mock.calls[0].arguments[0], { ...Friend.betweenUsers(ME, OTHER), status: 'pending' });
});

test('joining twice keeps one participant, and leaving removes every duplicate', async () => {
    stub(Participant, 'findOne', { participantId: 4 });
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

test('the participants of an event show only their name and image', async () => {
    const member = { _id: ME, name: 'x', image: 'y' };
    // Older data can hold the same person twice
    const find = stub(Participant, 'find', [{ member }, { member: null }, { member }]);
    const { status, body } = await call('GET', `/participant/event/${ITEM}`);
    assert.deepEqual([status, body], [200, [{ _id: ME, name: 'x', image: 'y' }]]);
    assert.equal(find.mock.calls[0].arguments[0].eventId, ITEM);
});
