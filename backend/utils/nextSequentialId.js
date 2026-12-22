/** Returns the highest value of `field` in the collection + 1, or 1 when it is empty. */
const nextSequentialId = async (Model, field) => {
    const latest = await Model.findOne().sort({ [field]: -1 });
    return latest ? parseInt(latest[field], 10) + 1 : 1;
};

module.exports = nextSequentialId;
