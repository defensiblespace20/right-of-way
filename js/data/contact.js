// Right of Way: where the Contact us form sends messages.
// The form posts to a form-delivery service, which forwards each message to the owner's inbox. Only the service's
// public key or form id appears here; the owner's email address is stored with the service and never in this code.
//   provider 'web3forms': key is the access key from https://web3forms.com
//   provider 'formspree': key is the form id from https://formspree.io (the part after /f/)
// With no key the tab explains that the form is not connected yet.
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};
RW.data.contact = { provider: 'web3forms', key: 'fdfd6351-cffe-4e0f-80ea-a2bc3986b655' };
