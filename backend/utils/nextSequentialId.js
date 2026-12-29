/** Returns the highest value of `field` in the collection + 1, or 1 when it is empty. */
const nextSequentialId = async (Model, field) => {
    // The ids of events are text: without numericOrdering "9" would be higher than "10"
    const latest = await Model.findOne().select(field).sort({ [field]: -1 })
        .collation({ locale: 'en', numericOrdering: true });
    return latest ? parseInt(latest[field], 10) + 1 : 1;
};

module.exports = nextSequentialId;
