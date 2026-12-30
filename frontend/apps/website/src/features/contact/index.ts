/** The feature's only public API: a route imports from here, never inside. */
export { ContactPage } from './pages/contact-page';
export { enquiryMessageKey, fetchContactDetails, fieldMessageKey, sendEnquiry } from './api';
export type { ContactDetails as ContactDetailsData, Enquiry, EnquiryProblem, SentEnquiry } from './api';
