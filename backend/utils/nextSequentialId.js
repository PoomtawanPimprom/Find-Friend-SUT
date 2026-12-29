/** Returns the highest value of `field` in the collection + 1, or 1 when it is empty. */
const nextSequentialId = async (Model, field) => {
    const query = Model.findOne().select(field).sort({ [field]: -1 });
    // The ids of events are text: without numericOrdering "9" would be higher than "10".
    // Not for numbers, because MongoDB does not use an index with another collation.
    if (Model.schema.path(field).instance === 'String') query.collation({ locale: 'en', numericOrdering: true });
    const latest = await query;
    return latest ? parseInt(latest[field], 10) + 1 : 1;
};

module.exports = nextSequentialId;
