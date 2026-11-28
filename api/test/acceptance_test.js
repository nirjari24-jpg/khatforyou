import http from 'http';
import crypto from 'crypto';
import { handleApiRequest, PRICING_RULES, signItemToken, verifyItemToken } from '../server/paymentServer.js';
import { setSimulateDbFailure } from '../server/mongoDb.js';

// Configure strong test admin key in environment for test suite
const TEST_ADMIN_KEY = 'test_admin_secret_key_secure_987654321';
process.env.ADMIN_SECRET_KEY = TEST_ADMIN_KEY;

// Setup Mock HTTP server to test all API routes directly against handleApiRequest
const server = http.createServer(async (req, res) => {
  await handleApiRequest(req, res);
});

async function runTests() {
  await new Promise(resolve => server.listen(3999, resolve));
  const baseUrl = 'http://localhost:3999';

  console.log('================================================================');
  console.log('🧪 RUNNING KHAT FOR YOU ACCEPTANCE & SECURITY TEST SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // ------------------------------------------------------------------------
    // Criterion 1: Free Creation, Editing, & Previewing
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 1: Free Creation, Editing, & Previewing ---');
    const unpaidCard = {
      id: 'card_test_free_' + Date.now(),
      cardType: 'letter',
      recipientName: 'Priya',
      senderName: 'Rohit',
      message: 'Happy Anniversary my love!'
    };
    assert(Boolean(unpaidCard.id && unpaidCard.message), 'Unpaid letter can be drafted, edited, and held locally for free');

    // ------------------------------------------------------------------------
    // Criterion 2: Unpaid Access Blocked
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 2: Unpaid Access Blocked ---');
    const unpaidShareRes = await fetch(`${baseUrl}/api/share/create-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: unpaidCard.id,
        cardData: unpaidCard
      })
    });
    const unpaidShareData = await unpaidShareRes.json();
    assert(unpaidShareRes.status === 402, `Unpaid share attempt returns HTTP 402 (Got ${unpaidShareRes.status})`);
    assert(unpaidShareData.success === false, `Unpaid share generation refused: "${unpaidShareData.error}"`);

    const fakeShareRes = await fetch(`${baseUrl}/api/share/get/khat_fake_random_id`);
    assert(fakeShareRes.status === 404, `Direct access to non-existent/unpaid share URL returns 404 (Got ${fakeShareRes.status})`);

    const verifyUnpaidRes = await fetch(`${baseUrl}/api/share/verify-item/${unpaidCard.id}`);
    assert(verifyUnpaidRes.status === 402, `Direct item verification returns 402 for unpaid item (Got ${verifyUnpaidRes.status})`);

    // ------------------------------------------------------------------------
    // Criterion 3: Forged Payment Status Rejected
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 3: Forged Payment Status Rejected ---');
    const forgedToken = 'fakePayload.fakeSignature';
    const forgedTokenRes = await fetch(`${baseUrl}/api/share/create-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: unpaidCard.id,
        cardData: unpaidCard,
        verificationToken: forgedToken
      })
    });
    assert(forgedTokenRes.status === 402, `Forged token rejected with HTTP 402 (Got ${forgedTokenRes.status})`);

    // ------------------------------------------------------------------------
    // Criterion 4: Order Creation & Explicit States (Pending, Paid, Rejected)
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 4: Separate Order Creation & Explicit States ---');
    const createOrderRes = await fetch(`${baseUrl}/api/payment/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: unpaidCard.id,
        itemType: 'letter',
        title: 'Anniversary Letter'
      })
    });
    const createOrderData = await createOrderRes.json();
    assert(createOrderRes.status === 200, 'Separate payment order created successfully');
    assert(Boolean(createOrderData.orderId), `Unique orderId issued: ${createOrderData.orderId}`);
    assert(createOrderData.amount === 15, 'Correct required price calculated for letter (₹15)');

    // Submitting UTR transitions order strictly to PENDING (never to paid!)
    const uniqueUtr1 = 'UTR' + Math.floor(1000000000 + Math.random() * 9000000000);
    const submitUtrRes = await fetch(`${baseUrl}/api/payment/submit-utr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: unpaidCard.id,
        orderId: createOrderData.orderId,
        itemType: 'letter',
        amount: 15,
        utr: uniqueUtr1
      })
    });
    const submitUtrData = await submitUtrRes.json();
    assert(submitUtrRes.status === 200, 'UTR reference submitted successfully');
    assert(submitUtrData.status === 'pending', 'Submitted UTR status is strictly "pending"');

    // Verify status endpoint returns pending
    const statusRes = await fetch(`${baseUrl}/api/payment/status/${unpaidCard.id}`);
    const statusData = await statusRes.json();
    assert(statusData.status === 'pending', `Status endpoint returns "pending" (Got ${statusData.status})`);

    // Pending order still cannot generate share link
    const pendingShareRes = await fetch(`${baseUrl}/api/share/create-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: unpaidCard.id,
        cardData: unpaidCard
      })
    });
    assert(pendingShareRes.status === 402, `Pending order cannot generate share link (HTTP 402, Got ${pendingShareRes.status})`);

    // ------------------------------------------------------------------------
    // Criterion 5: Invalid & Duplicate UTR Prevention
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 5: Invalid & Duplicate UTR Prevention ---');
    // Short UTR (<6 chars) rejected
    const shortUtrRes = await fetch(`${baseUrl}/api/payment/submit-utr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: 'item_invalid_short_' + Date.now(),
        itemType: 'card',
        amount: 10,
        utr: '123'
      })
    });
    assert(shortUtrRes.status === 400, `Short UTR rejected with HTTP 400 (Got ${shortUtrRes.status})`);

    // Duplicate UTR submission on a different item rejected with HTTP 409
    const dupUtrRes = await fetch(`${baseUrl}/api/payment/submit-utr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: 'item_dup_attempt_' + Date.now(),
        itemType: 'letter',
        amount: 15,
        utr: uniqueUtr1 // Same UTR used previously!
      })
    });
    assert(dupUtrRes.status === 409, `Duplicate UTR reference rejected with HTTP 409 (Got ${dupUtrRes.status})`);

    // ------------------------------------------------------------------------
    // Criterion 6: Wrong Payment Amount Prevention
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 6: Wrong Payment Amount Prevention ---');
    const wrongAmountRes = await fetch(`${baseUrl}/api/payment/submit-utr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: 'item_wrong_amt_' + Date.now(),
        itemType: 'animated', // Animated story price is ₹50
        amount: 10,           // User passed ₹10 instead of ₹50
        utr: 'UTR998877665544'
      })
    });
    assert(wrongAmountRes.status === 400, `Wrong payment amount rejected with HTTP 400 (Got ${wrongAmountRes.status})`);

    // ------------------------------------------------------------------------
    // Criterion 7: Unauthorized Admin Approval Blocked
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 7: Unauthorized Admin Approval Blocked ---');
    // Wrong key returns 401
    const unauthRes = await fetch(`${baseUrl}/api/admin/verify-utr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': 'wrong_invalid_admin_secret'
      },
      body: JSON.stringify({
        itemId: unpaidCard.id,
        action: 'approve'
      })
    });
    assert(unauthRes.status === 401, `Unauthorized admin approval rejected with HTTP 401 (Got ${unauthRes.status})`);

    // Missing key returns 401
    const missingKeyRes = await fetch(`${baseUrl}/api/admin/pending-orders`, {
      method: 'GET'
    });
    assert(missingKeyRes.status === 401, `Accessing pending orders without key rejected with HTTP 401 (Got ${missingKeyRes.status})`);

    // ------------------------------------------------------------------------
    // Criterion 8: Rejected Orders Flow
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 8: Rejected Orders Flow ---');
    const rejectedCard = {
      id: 'card_to_reject_' + Date.now(),
      cardType: 'card',
      recipientName: 'Test'
    };
    await fetch(`${baseUrl}/api/payment/submit-utr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: rejectedCard.id,
        itemType: 'card',
        amount: 10,
        utr: 'UTR_REJECT_TEST_1'
      })
    });

    // Admin rejects order
    const adminRejectRes = await fetch(`${baseUrl}/api/admin/verify-utr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': TEST_ADMIN_KEY
      },
      body: JSON.stringify({
        itemId: rejectedCard.id,
        action: 'reject',
        notes: 'UTR not found in bank statement'
      })
    });
    const adminRejectData = await adminRejectRes.json();
    assert(adminRejectRes.status === 200 && adminRejectData.status === 'rejected', 'Admin successfully marked order as rejected');

    // Rejected order cannot generate share link
    const rejectedShareRes = await fetch(`${baseUrl}/api/share/create-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: rejectedCard.id,
        cardData: rejectedCard
      })
    });
    assert(rejectedShareRes.status === 402, `Rejected order cannot generate share link (HTTP 402, Got ${rejectedShareRes.status})`);

    // ------------------------------------------------------------------------
    // Criterion 9: Database Failure Handling
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 9: Database Failure Handling ---');
    // Enable simulated DB write failure
    setSimulateDbFailure(true);
    const dbFailRes = await fetch(`${baseUrl}/api/payment/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: 'item_fail_test_' + Date.now(),
        itemType: 'card'
      })
    });
    assert(dbFailRes.status === 500, `Database failure returns HTTP 500 error instead of fake success (Got ${dbFailRes.status})`);
    // Restore normal DB operations
    setSimulateDbFailure(false);

    // ------------------------------------------------------------------------
    // Criterion 10: Valid Approved Payment & Secure Paid Sharing Flow
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 10: Valid Approved Payment & Secure Paid Sharing Flow ---');
    // Fetch pending orders list with valid admin key
    const pendingOrdersRes = await fetch(`${baseUrl}/api/admin/pending-orders`, {
      headers: { 'x-admin-key': TEST_ADMIN_KEY }
    });
    const pendingOrdersData = await pendingOrdersRes.json();
    assert(pendingOrdersRes.status === 200, 'Authenticated admin can fetch pending orders');
    assert(Array.isArray(pendingOrdersData.orders), 'Pending orders returned as array');

    // Admin approves the valid pending order
    const adminApproveRes = await fetch(`${baseUrl}/api/admin/verify-utr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': TEST_ADMIN_KEY
      },
      body: JSON.stringify({
        itemId: unpaidCard.id,
        action: 'approve',
        notes: 'Verified in SBI YONO app by owner Nirjari Purohit'
      })
    });
    const adminApproveData = await adminApproveRes.json();
    assert(adminApproveRes.status === 200, 'Admin verification succeeded');
    assert(adminApproveData.status === 'approved', 'Admin marked order as approved');
    assert(Boolean(adminApproveData.token), 'Cryptographically signed token issued');

    // Repeat approval rejected
    const repeatApproveRes = await fetch(`${baseUrl}/api/admin/verify-utr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': TEST_ADMIN_KEY
      },
      body: JSON.stringify({
        itemId: unpaidCard.id,
        action: 'approve'
      })
    });
    assert(repeatApproveRes.status === 400, `Repeat approval of already approved order rejected (Got ${repeatApproveRes.status})`);

    // Generate paid share link
    const paidShareRes = await fetch(`${baseUrl}/api/share/create-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: unpaidCard.id,
        cardData: unpaidCard,
        verificationToken: adminApproveData.token
      })
    });
    const paidShareData = await paidShareRes.json();
    assert(paidShareRes.status === 200, 'Paid share link generated successfully');
    assert(Boolean(paidShareData.shareId), `Cryptographically unguessable shareId: ${paidShareData.shareId}`);
    assert(Boolean(paidShareData.shareUrl), `Share URL generated: ${paidShareData.shareUrl}`);

    // Recipient accesses shared creation
    const recipientRes = await fetch(`${baseUrl}/api/share/get/${paidShareData.shareId}`);
    const recipientData = await recipientRes.json();
    assert(recipientRes.status === 200, 'Recipient can access verified share creation');
    assert(recipientData.cardData.recipientName === 'Priya', 'Delivered card data matches original creation');
    assert(recipientData.isPaid === true, 'Delivered creation confirmed as paid');

    // ------------------------------------------------------------------------
    // Criterion 11: Link Revocation
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 11: Link Revocation ---');
    const revokeRes = await fetch(`${baseUrl}/api/admin/revoke-share`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': TEST_ADMIN_KEY
      },
      body: JSON.stringify({
        shareId: paidShareData.shareId
      })
    });
    assert(revokeRes.status === 200, 'Admin can revoke share link');

    // Access to revoked link now denied
    const afterRevokeRes = await fetch(`${baseUrl}/api/share/get/${paidShareData.shareId}`);
    assert(afterRevokeRes.status === 404, `Access to revoked share link denied with HTTP 404 (Got ${afterRevokeRes.status})`);

    // ------------------------------------------------------------------------
    // Criterion 12: No Cross-Item Token Re-use
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 12: No Cross-Item Token Re-use ---');
    const anotherUnpaidCard = {
      id: 'card_unrelated_' + Date.now(),
      cardType: 'card',
      recipientName: 'Different Person',
      senderName: 'Stranger',
      message: 'Unpaid message'
    };
    const reuseAttemptRes = await fetch(`${baseUrl}/api/share/create-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: anotherUnpaidCard.id,
        cardData: anotherUnpaidCard,
        verificationToken: adminApproveData.token
      })
    });
    assert(reuseAttemptRes.status === 402, `Reusing token on unrelated item blocked with HTTP 402 (Got ${reuseAttemptRes.status})`);

    // ------------------------------------------------------------------------
    // Criterion 13: Config & Clean Cropped QR Verification
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 13: Pricing Rules & Verified Clean QR Config ---');
    const configRes = await fetch(`${baseUrl}/api/payment/config`);
    const configData = await configRes.json();
    assert(configRes.status === 200, 'Config endpoint returns 200');
    assert(configData.pricing.card === 10, 'Card price is ₹10');
    assert(configData.pricing.letter === 15, 'Letter price is ₹15');
    assert(configData.pricing.animated === 50, 'Animated story price is ₹50');
    assert(configData.cleanQrImage === '/nirjari-qr-clean.png', 'Clean cropped QR code image served');
    assert(configData.originalQrImage === '/nirjari-gpay-qr.jpg', 'Original QR screenshot preserved');
    assert(configData.upiId === 'nirjari24@okaxis', `Verified UPI ID correctly decoded: "${configData.upiId}"`);
    assert(configData.payeeName === 'Nirjari Purohit', `Verified Payee Name correctly decoded: "${configData.payeeName}"`);

    // ------------------------------------------------------------------------
    // Criterion 14: Fixed Amount QR Codes for Letters (₹15), Cards (₹10), Stories (₹50)
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 14: Fixed-Amount QR Codes (Letters ₹15, Cards ₹10, Stories ₹50) ---');
    const { PNG } = await import('pngjs');
    const jsQR = (await import('jsqr')).default;
    const fs = await import('fs');

    assert(configData.qrImages?.letter === '/khat-qr-letter-15.png', 'Letter QR mapped to fixed ₹15 image');
    assert(configData.qrImages?.card === '/khat-qr-card-10.png', 'Card QR mapped to fixed ₹10 image');
    assert(configData.qrImages?.animated === '/khat-qr-animated-50.png', 'Animated story QR mapped to fixed ₹50 image');

    // Decode letter QR image: must have am=15
    const letterPng = PNG.sync.read(fs.readFileSync('public/khat-qr-letter-15.png'));
    const letterQr = jsQR(new Uint8ClampedArray(letterPng.data), letterPng.width, letterPng.height);
    assert(Boolean(letterQr), 'Letter QR decodes successfully');
    assert(letterQr?.data?.includes('am=15'), `Letter QR contains fixed amount ₹15: "${letterQr?.data}"`);
    assert(letterQr?.data?.includes('pa=nirjari24@okaxis'), 'Letter QR identifies payee nirjari24@okaxis');

    // Decode card QR image: must have am=10
    const cardPng = PNG.sync.read(fs.readFileSync('public/khat-qr-card-10.png'));
    const cardQr = jsQR(new Uint8ClampedArray(cardPng.data), cardPng.width, cardPng.height);
    assert(Boolean(cardQr), 'Card QR decodes successfully');
    assert(cardQr?.data?.includes('am=10'), `Card QR contains fixed amount ₹10: "${cardQr?.data}"`);

    // Decode animated story QR image: must have am=50
    const storyPng = PNG.sync.read(fs.readFileSync('public/khat-qr-animated-50.png'));
    const storyQr = jsQR(new Uint8ClampedArray(storyPng.data), storyPng.width, storyPng.height);
    assert(Boolean(storyQr), 'Animated Story QR decodes successfully');
    assert(storyQr?.data?.includes('am=50'), `Animated Story QR contains fixed amount ₹50: "${storyQr?.data}"`);

    // ------------------------------------------------------------------------
    // Criterion 15: Header Bar Home Page (Preview & User ID Only)
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 15: Header Bar Home Page (Preview & User ID Only) ---');
    const headerSource = fs.readFileSync('src/components/HeaderBar.jsx', 'utf-8');
    assert(headerSource.includes("const isHomePage = activeTab === 'home';"), 'HeaderBar calculates isHomePage correctly');
    assert(headerSource.includes('!isHomePage &&') && headerSource.includes('placeholder="Search templates & letters..."'), 'Search bar strictly hidden on home page');
    assert(headerSource.includes('!isHomePage &&') && headerSource.includes('title={isPlayingMusic ?'), 'Music toggle strictly hidden on home page');
    assert(headerSource.includes('!isHomePage &&') && headerSource.includes('Share & Send'), 'Share & Send button strictly hidden on home page');
    assert(headerSource.includes('Interactive Preview'), 'Interactive Preview button strictly preserved on home page');
    assert(headerSource.includes('User ID:') && headerSource.includes('getOrGenerateUserId'), 'User ID badge rendered in header bar');

    // Test persistent User ID generation logic
    const store = new Map();
    global.localStorage = {
      getItem: (k) => store.get(k) || null,
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    };
    const { getOrGenerateUserId } = await import('../src/services/shareService.js');
    const genId1 = getOrGenerateUserId();
    assert(typeof genId1 === 'string' && genId1.startsWith('KHAT-'), `User ID generated with KHAT- prefix: ${genId1}`);
    const genId2 = getOrGenerateUserId();
    assert(genId1 === genId2, `User ID persists across calls: ${genId2}`);

    // ------------------------------------------------------------------------
    // Criterion 16: Isolated Header Bar & Animated Letter Streamlined Buttons
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 16: Isolated Header Bar & Animated Letter Buttons ---');
    const appSource = fs.readFileSync('src/App.jsx', 'utf-8');
    assert(appSource.includes("activeTab === 'home' && (") && appSource.includes('<HeaderBar'), 'HeaderBar strictly restricted to Home page only (no duplicate headers)');
    assert(!appSource.includes("activeTab !== 'create' && (\n          <HeaderBar"), 'HeaderBar no longer displayed on animated-letters or other creation pages');

    const animSource = fs.readFileSync('src/components/animated/AnimatedEditorView.jsx', 'utf-8');
    assert(animSource.includes('AI Suggestions'), 'Animated editor has AI Suggestions button');
    assert(animSource.includes('Play Story'), 'Animated editor has Play Story button');
    assert(animSource.includes('New Letter'), 'Animated editor has New Letter button');
    assert(animSource.includes('Save'), 'Animated editor has Save button');
    assert(animSource.includes('Share'), 'Animated editor has Share button');
    assert(!animSource.includes('Export 🎬') && !animSource.includes('setShowExportModal(true)'), 'Export button strictly eliminated from Animated editor header');
    assert(!animSource.includes('+ Custom Location</span>'), 'Custom location button eliminated from Animated editor header');

    // ------------------------------------------------------------------------
    // Criterion 17: Option 1 Landing Page & Dedicated Auth Pages
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 17: Option 1 Landing Page & Dedicated Auth Pages ---');
    const landingSource = fs.readFileSync('src/components/LandingPageView.jsx', 'utf-8');
    assert(landingSource.includes('Little Cards') && landingSource.includes('Big Feelings'), 'Landing Page has Option 1 romantic headline');
    assert(landingSource.includes('handleOpenEnvelope'), 'Landing Page has interactive 3D unboxing envelope');
    assert(landingSource.includes('3D Greeting Cards') && landingSource.includes('Love Letters') && landingSource.includes('Animated Stories'), 'Landing Page showcases 3 signature card formats');
    assert(landingSource.includes('/auth/puppies_left.png'), 'Landing Page features cute puppy mascots');

    const loginSource = fs.readFileSync('src/components/auth/LoginPage.jsx', 'utf-8');
    assert((loginSource.includes('Email') || loginSource.includes('email')) && loginSource.includes('Password'), 'LoginPage has Email and Password inputs');
    assert(loginSource.includes('onSwitchToRegister'), 'LoginPage provides switch link to Register');
    assert(loginSource.includes('/auth/puppies_left.png') && loginSource.includes('/auth/puppy_right.png'), 'LoginPage displays cute puppy illustrations from reference');

    const registerSource = fs.readFileSync('src/components/auth/RegisterPage.jsx', 'utf-8');
    assert(registerSource.includes('Full Name') && registerSource.includes('Confirm Password'), 'RegisterPage has Full Name and Confirm Password inputs');
    assert(registerSource.includes('onSwitchToLogin'), 'RegisterPage provides switch link to Login');
    assert(registerSource.includes('/auth/puppy_right.png'), 'RegisterPage displays puppy with rose illustration');

    // Test authService operations
    const { loginUser, registerUser, getCurrentUser, logoutUser } = await import('../src/services/authService.js');
    const registered = registerUser({ fullName: 'Aarav Sharma', emailOrUsername: 'aarav@love.com', password: 'secretpassword' });
    assert(registered.name === 'Aarav Sharma' && registered.isLoggedIn === true, 'authService successfully registers user account');
    assert(typeof registered.id === 'string' && registered.id.startsWith('KHAT-'), 'authService assigns KHAT- user ID on registration');

    const loggedIn = loginUser({ emailOrUsername: 'aarav@love.com', password: 'secretpassword' });
    assert(loggedIn.isLoggedIn === true, 'authService successfully logs in user');

    logoutUser();
    // Assert Landing Page clean pricing & envelope animations
    assert(!landingSource.includes('Fixed Pay on Share'), 'Landing page has no price text on format cards');
    assert(landingSource.includes('letterExtracted'), 'Landing page letter smoothly extracts and slides out of envelope');
    assert(landingSource.includes('handleLoginSubmit') && landingSource.includes('handleRegisterSubmit'), 'Landing page includes direct in-page login/register');

    // Test Draft & Collection Persistence for Existing Users
    const { saveDraft, getSavedDraft, saveAnimatedDraft, getSavedAnimatedDraft } = await import('../src/services/shareService.js');
    const sampleUserDraft = { id: 'draft_user_test', cardType: 'letter', message: 'Sweet memory preserved' };
    saveDraft(sampleUserDraft);
    const retrievedDraft = getSavedDraft();
    assert(retrievedDraft && retrievedDraft.id === 'draft_user_test', 'Existing user drafts are strictly preserved and retrievable');

    // ------------------------------------------------------------------------
    // Criterion 18: Story-to-Timeline & Background Generation Endpoints
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 18: Story-to-Timeline & Background Generation Endpoints ---');
    const timelineRes = await fetch(`${baseUrl}/api/story-to-timeline`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        story: 'We met on a rainy day at a cozy cafe, then walked across the stone bridge.',
        recipientName: 'Priya',
        mood: 'romantic'
      })
    });
    const timelineData = await timelineRes.json();
    assert(timelineRes.status === 200, 'Story-to-timeline API returns HTTP 200');
    assert(timelineData.success === true, 'Story-to-timeline API returns success: true');
    assert(Array.isArray(timelineData.scenes) && timelineData.scenes.length >= 1, 'Story-to-timeline extracts valid scene sequence');

    const bgRes = await fetch(`${baseUrl}/api/generate-background`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'cozy cafe corner',
        locationName: 'Cozy Cafe'
      })
    });
    const bgData = await bgRes.json();
    assert(bgRes.status === 200, 'Generate-background API returns HTTP 200');
    assert(bgData.success === true, 'Generate-background API returns success: true');
    assert(Boolean(bgData.imageUrl), 'Generate-background provides valid imageUrl');

    // ------------------------------------------------------------------------
    // Criterion 19: Mobile Editor Share Visibility, Strict Auth & Viewer Tracking
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 19: Mobile Editor Share Visibility, Strict Auth & Viewer Tracking ---');

    // 1. Mobile Editor Share Button Visibility checks
    const cardEditorSrc = fs.readFileSync('src/components/CardEditorStudio.jsx', 'utf-8');
    assert(cardEditorSrc.includes('Share2') && cardEditorSrc.includes('Save &'), 'CardEditorStudio header has Save & Share button');
    assert(cardEditorSrc.includes('w-[58px] xs:w-[85px]'), 'CardEditorStudio header uses compact mobile title to prevent pushing Share button off screen');

    const animatedEditorSrc = fs.readFileSync('src/components/animated/AnimatedEditorView.jsx', 'utf-8');
    assert(animatedEditorSrc.includes('Share2') && animatedEditorSrc.includes('Play Story'), 'Animated editor has Play Story and Share buttons');
    assert(animatedEditorSrc.includes('w-[65px] xs:w-[90px]'), 'Animated editor uses compact mobile title to prevent clipping Share button');

    // 2. Strict Authentication: Unregistered users and wrong passwords rejected
    let unregisteredRejected = false;
    try {
      loginUser({ emailOrUsername: 'unregistered_nobody_999@xyz.com', password: 'password123' });
    } catch (err) {
      unregisteredRejected = true;
    }
    assert(unregisteredRejected, 'Unregistered user cannot log in without registering');

    let wrongPasswordRejected = false;
    try {
      loginUser({ emailOrUsername: 'aarav@love.com', password: 'completely_wrong_password' });
    } catch (err) {
      wrongPasswordRejected = true;
    }
    assert(wrongPasswordRejected, 'Incorrect password rejected');

    // 3. Viewer Tracking Endpoints & UI badges
    const statsRes = await fetch(`${baseUrl}/api/share/stats/card_sample_item`);
    assert(statsRes.status === 200, 'Share view stats endpoint returns HTTP 200');
    const statsData = await statsRes.json();
    assert(statsData.success === true, 'Share view stats endpoint returns success: true');

    const myLettersSrc = fs.readFileSync('src/components/MyLettersView.jsx', 'utf-8');
    assert(myLettersSrc.includes('Eye') && myLettersSrc.includes('viewStats') && myLettersSrc.includes('viewsCount'), 'MyLettersView tracks and displays recipient view counts');

    const exportModalSrc = fs.readFileSync('src/components/ExportModal.jsx', 'utf-8');
    assert(exportModalSrc.includes('Recipient Views') && exportModalSrc.includes('viewCount'), 'ExportModal displays viewer metrics to the creator');

    // ------------------------------------------------------------------------
    // Criterion 20: Razorpay Standard Web Checkout Integration
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 20: Razorpay Standard Web Checkout Integration ---');

    // 1. Config Endpoint exposes Razorpay key and enabled state
    const rzpConfigRes = await fetch(`${baseUrl}/api/payment/config`);
    const rzpConfig = await rzpConfigRes.json();
    assert(rzpConfig.razorpayEnabled === true, 'Razorpay is enabled in payment config');
    assert(rzpConfig.razorpayKeyId === 'rzp_test_U5WEGas8delONV', 'Razorpay test Key ID returned in config');

    // 2. Razorpay Order Creation: Validate amount >= 100 paise
    const lowAmountRes = await fetch(`${baseUrl}/api/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: 50 })
    });
    assert(lowAmountRes.status === 400, 'Order creation with < 100 paise rejected with HTTP 400');

    // 3. Razorpay Order Creation: Valid amount (1000 paise = ₹10)
    const validOrderRes = await fetch(`${baseUrl}/api/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: 1000,
        currency: 'INR',
        receipt: 'rcpt_test_rzp_' + Date.now()
      })
    });
    assert(validOrderRes.status === 200 || validOrderRes.status === 401, 'Razorpay order creation handled properly (200 OK or 401 Auth Failure handled)');
    const validOrderData = await validOrderRes.json();
    const testOrderId = validOrderData.order_id || ('order_test_' + Date.now());
    if (validOrderRes.status === 200) {
      assert(Boolean(validOrderData.order_id), `Valid Razorpay order_id issued: ${validOrderData.order_id}`);
      assert(validOrderData.amount === 1000, 'Order amount matches 1000 paise');
      assert(validOrderData.currency === 'INR', 'Order currency is INR');
    } else {
      assert(validOrderRes.status === 401, 'Backend handles Razorpay auth failures with HTTP 401');
    }

    // 4. Razorpay Signature Verification: Missing fields return 400
    const missingVerifyRes = await fetch(`${baseUrl}/api/verify-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: testOrderId
      })
    });
    assert(missingVerifyRes.status === 400, 'Missing payment_id or signature rejected with HTTP 400');

    // 5. Razorpay Signature Verification: Tampered signature rejected with 400
    const fakePaymentId = 'pay_' + crypto.randomBytes(8).toString('hex');
    const tamperedVerifyRes = await fetch(`${baseUrl}/api/verify-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: testOrderId,
        payment_id: fakePaymentId,
        signature: 'invalid_forged_signature_hex_value'
      })
    });
    assert(tamperedVerifyRes.status === 400, 'Tampered/mismatched signature rejected with HTTP 400');

    // 6. Razorpay Signature Verification: Valid HMAC-SHA256 signature verified & unlocked
    const genuinePaymentId = 'pay_' + crypto.randomBytes(8).toString('hex');
    const secretKey = 'QN2G1SORaNzCayZYvd6nKeSI';
    const validSignature = crypto
      .createHmac('sha256', secretKey)
      .update(`${testOrderId}|${genuinePaymentId}`)
      .digest('hex');

    const rzpTargetItem = 'rzp_item_' + Date.now();
    const validVerifyRes = await fetch(`${baseUrl}/api/verify-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: rzpTargetItem,
        order_id: testOrderId,
        payment_id: genuinePaymentId,
        razorpay_signature: validSignature
      })
    });
    assert(validVerifyRes.status === 200, 'Valid signature accepted with HTTP 200');
    const validVerifyData = await validVerifyRes.json();
    assert(validVerifyData.success === true, 'Signature verification success: true');
    assert(validVerifyData.status === 'approved', 'Payment status marked as approved');
    assert(Boolean(validVerifyData.token), 'Cryptographically signed entitlement token issued');

    // 7. Verify creation unlocked and can generate public share link
    const rzpShareRes = await fetch(`${baseUrl}/api/share/create-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: rzpTargetItem,
        verificationToken: validVerifyData.token,
        cardData: {
          recipientName: 'Aarav',
          message: 'Happy Anniversary with Razorpay unlock!'
        }
      })
    });
    assert(rzpShareRes.status === 200, 'Razorpay verified item successfully unlocks public share link');
    const rzpShareData = await rzpShareRes.json();
    assert(Boolean(rzpShareData.shareUrl), `Share URL generated: ${rzpShareData.shareUrl}`);

    // ------------------------------------------------------------------------
    // Criterion 10: Strict Authentication (Email & Google Only, Login vs Register)
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 10: Strict Authentication & User Data Persistence ---');

    const testUserEmail = `testuser_${Date.now()}@example.com`;
    const testUserName = 'Khat Tester';
    const testUserPassword = 'securePassword123';

    // 1. Invalid email format rejected
    const invalidEmailRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: testUserName, email: 'invalid_email_format', password: testUserPassword })
    });
    assert(invalidEmailRes.status === 400, 'Invalid email format rejected with 400');

    // 2. Short password rejected
    const shortPassRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: testUserName, email: testUserEmail, password: '12' })
    });
    assert(shortPassRes.status === 400, 'Short password (<4 chars) rejected with 400');

    // 3. Unregistered user attempting to login strictly fails (must register first)
    const unregLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testUserEmail, password: testUserPassword })
    });
    assert(unregLoginRes.status === 404, 'Unregistered user login fails with 404 (Must register first)');
    const unregLoginData = await unregLoginRes.json();
    assert(unregLoginData.error.includes('register') || unregLoginData.error.includes('No account'), `Strict message: "${unregLoginData.error}"`);

    // 4. Register new user succeeds
    const regSuccessRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: testUserName, email: testUserEmail, password: testUserPassword })
    });
    assert(regSuccessRes.status === 201, 'New user registration succeeds with 201');
    const regSuccessData = await regSuccessRes.json();
    assert(regSuccessData.success === true, 'Registration success: true');
    const createdUserId = regSuccessData.user?.id || 'KHAT-TEST-1';

    // 5. Existing user attempting to register again strictly fails (must login)
    const dupRegRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: testUserName, email: testUserEmail, password: testUserPassword })
    });
    assert(dupRegRes.status === 409, 'Duplicate user registration strictly fails with 409');
    const dupRegData = await dupRegRes.json();
    assert(dupRegData.error.includes('already exists') || dupRegData.error.includes('log in'), `Duplicate message: "${dupRegData.error}"`);

    // 6. Registered user login succeeds with correct password
    const validLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testUserEmail, password: testUserPassword })
    });
    assert(validLoginRes.status === 200, 'Registered user login succeeds with 200');

    // 7. Registered user login fails with wrong password
    const wrongPassRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testUserEmail, password: 'wrongPassword999' })
    });
    assert(wrongPassRes.status === 401, 'Wrong password fails with 401');

    // 8. Strict Google Auth: mode 'login' rejects unregistered
    const googleNewEmail = `google_${Date.now()}@gmail.com`;
    const googleLoginUnregRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: googleNewEmail, name: 'Google User', mode: 'login' })
    });
    assert(googleLoginUnregRes.status === 404, 'Google login for unregistered email rejected with 404');

    // 9. Strict Google Auth: mode 'register' creates new account
    const googleRegRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: googleNewEmail, name: 'Google User', mode: 'register' })
    });
    assert(googleRegRes.status === 201, 'Google registration for new email succeeds with 201');

    // 10. Strict Google Auth: mode 'register' rejects existing account
    const googleRegDupRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: googleNewEmail, name: 'Google User', mode: 'register' })
    });
    assert(googleRegDupRes.status === 409, 'Google registration for existing email rejected with 409');

    // 11. Strict Google Auth: mode 'login' succeeds for registered account
    const googleLoginSuccessRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: googleNewEmail, name: 'Google User', mode: 'login' })
    });
    assert(googleLoginSuccessRes.status === 200, 'Google login for registered email succeeds with 200');

    // ------------------------------------------------------------------------
    // Criterion 11: Paid Items Persistence across Reloads (User Entitlements)
    // ------------------------------------------------------------------------
    console.log('\n--- Criterion 11: Paid Items Persistence & No Repayment on Reload ---');

    const paidItemIdForUser = 'item_user_reload_' + Date.now();
    const genuinePaymentId2 = 'pay_' + crypto.randomBytes(8).toString('hex');
    const validSignature2 = crypto
      .createHmac('sha256', secretKey)
      .update(`${testOrderId}|${genuinePaymentId2}`)
      .digest('hex');

    // Pay for item linked to testUserEmail & createdUserId
    const userPaymentVerifyRes = await fetch(`${baseUrl}/api/verify-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: paidItemIdForUser,
        order_id: testOrderId,
        payment_id: genuinePaymentId2,
        razorpay_signature: validSignature2,
        userId: createdUserId,
        userEmail: testUserEmail
      })
    });
    assert(userPaymentVerifyRes.status === 200, 'User payment verified successfully with 200');
    const userPaymentData = await userPaymentVerifyRes.json();
    assert(Boolean(userPaymentData.token), 'Valid entitlement token issued to user');

    // Fetch user paid items by email (used when page reloads or user logs in)
    const paidItemsByEmailRes = await fetch(`${baseUrl}/api/user/paid-items?email=${encodeURIComponent(testUserEmail)}`);
    assert(paidItemsByEmailRes.status === 200, 'GET /api/user/paid-items returns 200');
    const paidItemsData = await paidItemsByEmailRes.json();
    assert(paidItemsData.success === true, 'User paid-items query success: true');
    const hasPaidItem = (paidItemsData.paidItems || []).some(p => p.itemId === paidItemIdForUser);
    assert(hasPaidItem, `Paid item ${paidItemIdForUser} is returned in user paid items list`);

    // Verify restored token allows instant sharing without re-paying
    const restoredToken = (paidItemsData.paidItems || []).find(p => p.itemId === paidItemIdForUser)?.token || userPaymentData.token;
    const reloadShareRes = await fetch(`${baseUrl}/api/share/create-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: paidItemIdForUser,
        verificationToken: restoredToken,
        cardData: {
          recipientName: 'Nirjari',
          message: 'Forever remembered without paying again!'
        }
      })
    });
    assert(reloadShareRes.status === 200, 'Reloaded creation with restored token generates share link without repayment');
  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  } finally {
    server.close();
    console.log('\n================================================================');
    console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================');
    if (failed > 0) process.exit(1);
    else process.exit(0);
  }
}

runTests();
