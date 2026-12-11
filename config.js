// Where the unlock form sends name + email.
// Leave formGuid empty to keep everything in the browser (nothing is sent anywhere).
// To collect sign-ups, create a HubSpot form (fields: firstname, lastname, email) and paste its GUID below.
window.BADGE_CONFIG = {
  hubspot: {
    portalId: "6344640",
    formGuid: "",
    // Optional: HubSpot subscription type ID for the "send me updates" checkbox (hidden when empty).
    subscriptionTypeId: null,
  },
  guidelinesUrl: "https://coder.com/docs/about/contributing/CODE_OF_CONDUCT",
  privacyUrl: "https://coder.com/legal/privacy-policy",
};
