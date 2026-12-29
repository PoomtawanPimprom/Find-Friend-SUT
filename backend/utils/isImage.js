/** Whether the value can be shown as a picture: an uploaded one, a web address, or none at all. */
const isImage = (value) => !value || /^(data:image\/|https?:\/\/)/i.test(value);

module.exports = isImage;
