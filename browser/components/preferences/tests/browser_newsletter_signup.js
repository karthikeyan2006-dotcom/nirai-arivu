/* Any copyright is dedicated to the Public Domain.
   http://creativecommons.org/publicdomain/zero/1.0/ */

"use strict";

add_task(async function test_support_and_newsletter_links_are_removed() {
  await openPreferencesViaOpenPreferencesAPI("paneAbout", { leaveOpen: true });
  const doc = gBrowser.selectedBrowser.contentDocument;
  for (const id of [
    "newsletterSignUp",
    "supportGetHelp",
    "supportShareIdeas",
    "helpButton",
  ]) {
    is(doc.getElementById(id), null, `${id} is not present`);
  }
  BrowserTestUtils.removeTab(gBrowser.selectedTab);
});
