import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const supabaseMock = readFileSync(new URL('./supabase-mock.mjs', import.meta.url), 'utf8');

async function signIn(page, seed) {
  await page.addInitScript(value => { window.__KROVEX_MOCK_SEED__ = value; }, seed);
  await page.route('https://esm.sh/**', route => route.fulfill({
    status: 200, contentType: 'text/javascript; charset=utf-8', body: supabaseMock
  }));
  await page.goto('/');
  await page.locator('#email').fill(seed.currentUser.email);
  await page.locator('#password').fill('MockPassword123!');
  await page.locator('#loginBtn').click();
  await expect(page.locator('#appView')).toBeVisible();
}

test('M6 — saves profile and account preferences to isolated mock state', async ({ page }) => {
  const seed = {
    currentUser: { id: 'settings-user-1', email: 'settings@example.test' },
    profiles: [{ id: 'settings-user-1', username: 'settingsuser', full_name: 'کاربر آزمایشی', bio: '' }],
    conversations: [], conversation_members: [], messages: [], user_settings: []
  };
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, seed);
  // The drawer overlays most of the viewport; click the exposed scrim strip outside its right-anchored panel.
  await page.locator('#drawerScrim').click({ position: { x: 2, y: 400 } });
  await page.locator('[data-tab="settings"]').click();

  await page.locator('#settingTheme').selectOption('light');
  await page.locator('#settingAccent').selectOption('emerald');
  await page.locator('#settingFontScale').evaluate(element => { element.value = '110'; element.dispatchEvent(new Event('input', { bubbles: true })); element.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.locator('#notifyGroups').uncheck();
  await expect(page.locator('#appearanceStatus')).toContainText('ذخیره شد');

  await page.locator('#settingsFullName').fill('نام جدید آزمایشی');
  await page.locator('#settingsBio').fill('توضیح آزمایشی');
  await page.locator('#saveProfileBtn').click();
  await expect(page.locator('#profileSettingsStatus')).toContainText('ذخیره شد');

  await page.locator('#settingsNewEmail').fill('updated@example.test');
  await page.locator('#changeEmailBtn').click();
  await expect(page.locator('#emailSettingsStatus')).toContainText('پیام تأیید');

  const state = await page.evaluate(() => ({
    settings: window.__KROVEX_MOCK_STATE__.user_settings,
    profile: window.__KROVEX_MOCK_STATE__.profiles[0],
    theme: document.documentElement.dataset.theme
  }));
  expect(state.settings).toEqual([
    expect.objectContaining({
      user_id: 'settings-user-1', theme: 'light', accent_color: 'emerald',
      font_scale: 1.1, notification_preferences: expect.objectContaining({ groups: false })
    })
  ]);
  expect(state.profile.full_name).toBe('نام جدید آزمایشی');
  expect(state.profile.bio).toBe('توضیح آزمایشی');
  expect(state.theme).toBe('light');
});

test('M6 — group settings enforce privacy gate and allow authorized rename', async ({ page }) => {
  const seed = {
    currentUser: { id: 'group-owner-2', email: 'owner2@example.test' },
    profiles: [
      { id: 'group-owner-2', username: 'owner_two', full_name: 'مالک گروه' },
      { id: 'group-member-2', username: 'member_two', full_name: 'عضو دوم' }
    ],
    conversations: [], conversation_members: [], messages: [], user_settings: []
  };
  await signIn(page, seed);
  page.on('dialog', async dialog => { await dialog.accept('گروه تنظیمات'); });
  await page.locator('#newGroupBtn').click();
  await expect(page.locator('#chatTitle')).toHaveText('گروه تنظیمات');
  await page.locator('#conversationSettingsBtn').click();
  await expect(page.locator('#groupMembersList')).toContainText('مالک');

  await expect(page.locator('#groupAddMemberBtn')).toBeDisabled();
  await expect(page.locator('#groupSettingsStatus')).toContainText('حریم خصوصی');

  await page.locator('#groupTitleInput').fill('گروه ویرایش‌شده');
  await page.locator('#saveGroupTitleBtn').click();
  await expect(page.locator('#chatTitle')).toHaveText('گروه ویرایش‌شده');

  const state = await page.evaluate(() => ({
    conversation: window.__KROVEX_MOCK_STATE__.conversations[0],
    members: window.__KROVEX_MOCK_STATE__.conversation_members
  }));
  expect(state.conversation.title).toBe('گروه ویرایش‌شده');
  expect(state.members).toHaveLength(1);
  expect(state.members.map(member => member.role)).toEqual(['owner']);
});

test('M6 — username-based member and direct-chat lookup stay disabled until secure lookup exists', async ({ page }) => {
  const seed = {
    currentUser: { id: 'lookup-user-3', email: 'lookup@example.test' },
    profiles: [{ id: 'lookup-user-3', username: 'lookupuser', full_name: 'کاربر آزمایشی' }],
    conversations: [], conversation_members: [], messages: [], user_settings: []
  };
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, seed);
  await expect(page.locator('#usernameInput')).toBeDisabled();
  await expect(page.locator('#newChatBtn')).toBeDisabled();
  await expect(page.locator('#addMemberBtn')).toBeDisabled();
  await expect(page.locator('#groupAddMemberBtn')).toBeDisabled();
  await expect(page.locator('#memberLookupStatus')).toContainText('جست‌وجوی پروفایل');
});


test('M7 — media attachments preview only after an explicit signed-URL request', async ({ page }) => {
  const seed = {
    currentUser: { id: 'media-user-7', email: 'media@example.test' },
    profiles: [{ id: 'media-user-7', username: 'mediauser', full_name: 'کاربر رسانه' }],
    conversations: [{ id: 'media-room-7', kind: 'direct', title: 'گفتگوی رسانه‌ای' }],
    conversation_members: [{ conversation_id: 'media-room-7', user_id: 'media-user-7', role: 'member' }],
    messages: [{
      id: 'media-message-7', conversation_id: 'media-room-7', sender_id: 'media-user-7',
      body: 'sample.gif', kind: 'image', created_at: '2026-12-24T10:00:00.000Z',
      metadata: { storage_path: 'media-room-7/media-user-7/sample.gif', file_name: 'sample.gif', mime_type: 'image/gif', byte_size: 1200 }
    }],
    user_settings: []
  };
  await signIn(page, seed);
  await page.locator('#conversationList .conv').click();
  const previewButton = page.locator('#feed .filelink');
  await expect(previewButton).toHaveText('نمایش تصویر / GIF');
  await previewButton.click();
  await expect(page.locator('#feed img.message-media')).toBeVisible();
  await expect(page.locator('#feed img.message-media')).toHaveAttribute('src', /storage\.example\.test\/signed/);
});


test('M7 — audio and video attachments use native controls after consent click', async ({ page }) => {
  const seed = {
    currentUser: { id: 'media-user-8', email: 'media8@example.test' },
    profiles: [{ id: 'media-user-8', username: 'mediauser8', full_name: 'کاربر رسانه' }],
    conversations: [{ id: 'media-room-8', kind: 'direct', title: 'گفتگوی صوتی و تصویری' }],
    conversation_members: [{ conversation_id: 'media-room-8', user_id: 'media-user-8', role: 'member' }],
    messages: [
      { id: 'media-audio-8', conversation_id: 'media-room-8', sender_id: 'media-user-8', body: 'voice.ogg', kind: 'file', created_at: '2026-12-24T10:01:00.000Z', metadata: { storage_path: 'media-room-8/media-user-8/voice.ogg', file_name: 'voice.ogg', mime_type: 'audio/ogg', byte_size: 1200 } },
      { id: 'media-video-8', conversation_id: 'media-room-8', sender_id: 'media-user-8', body: 'clip.mp4', kind: 'file', created_at: '2026-12-24T10:02:00.000Z', metadata: { storage_path: 'media-room-8/media-user-8/clip.mp4', file_name: 'clip.mp4', mime_type: 'video/mp4', byte_size: 2400 } }
    ],
    user_settings: []
  };
  await signIn(page, seed);
  await page.locator('#conversationList .conv').click();
  const audioButton = page.locator('#feed .filelink').filter({ hasText: 'پخش صدا' });
  const videoButton = page.locator('#feed .filelink').filter({ hasText: 'پخش ویدیو' });
  await expect(audioButton).toBeVisible();
  await expect(videoButton).toBeVisible();
  await audioButton.click();
  await videoButton.click();
  await expect(page.locator('#feed audio.message-media[controls]')).toBeVisible();
  await expect(page.locator('#feed video.message-media[controls]')).toBeVisible();
});


test('M7 — document attachments become safe external links only after explicit request', async ({ page }) => {
  const seed = {
    currentUser: { id: 'media-user-9', email: 'media9@example.test' },
    profiles: [{ id: 'media-user-9', username: 'mediauser9', full_name: 'کاربر سند' }],
    conversations: [{ id: 'media-room-9', kind: 'direct', title: 'گفتگوی اسناد' }],
    conversation_members: [{ conversation_id: 'media-room-9', user_id: 'media-user-9', role: 'member' }],
    messages: [{
      id: 'media-pdf-9', conversation_id: 'media-room-9', sender_id: 'media-user-9',
      body: 'guide.pdf', kind: 'file', created_at: '2026-12-24T10:03:00.000Z',
      metadata: { storage_path: 'media-room-9/media-user-9/guide.pdf', file_name: 'guide.pdf', mime_type: 'application/pdf', byte_size: 3400 }
    }],
    user_settings: []
  };
  await signIn(page, seed);
  await page.locator('#conversationList .conv').click();
  const openButton = page.locator('#feed .filelink').filter({ hasText: 'دریافت فایل' });
  await expect(openButton).toBeVisible();
  await openButton.click();
  const link = page.locator('#feed a.filelink');
  await expect(link).toHaveText('باز کردن فایل');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(link).toHaveAttribute('href', /storage\.example\.test\/signed/);
});


test('M7 — failed signed-URL requests keep the attachment retryable', async ({ page }) => {
  const seed = {
    currentUser: { id: 'media-user-10', email: 'media10@example.test' },
    profiles: [{ id: 'media-user-10', username: 'mediauser10', full_name: 'کاربر پیوست' }],
    conversations: [{ id: 'media-room-10', kind: 'direct', title: 'گفتگوی پیوست' }],
    conversation_members: [{ conversation_id: 'media-room-10', user_id: 'media-user-10', role: 'member' }],
    messages: [{
      id: 'media-fail-10', conversation_id: 'media-room-10', sender_id: 'media-user-10',
      body: 'private.pdf', kind: 'file', created_at: '2026-12-24T10:04:00.000Z',
      metadata: { storage_path: 'media-room-10/media-user-10/signed-url-error.pdf', file_name: 'private.pdf', mime_type: 'application/pdf', byte_size: 1200 }
    }],
    user_settings: []
  };
  await signIn(page, seed);
  await page.locator('#conversationList .conv').click();
  const button = page.locator('#feed .filelink').filter({ hasText: 'دریافت فایل' });
  await expect(button).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await button.click();
  await expect(button).toBeEnabled();
  await expect(button).toHaveText('دریافت فایل');
  await expect(page.locator('#feed a.filelink')).toHaveCount(0);
});


test('M7 — successful upload persists the message and attachment index', async ({ page }) => {
  const seed = {
    currentUser: { id: 'media-user-11', email: 'media11@example.test' },
    profiles: [{ id: 'media-user-11', username: 'mediauser11', full_name: 'کاربر بارگذاری' }],
    conversations: [{ id: 'media-room-11', kind: 'direct', title: 'گفتگوی بارگذاری' }],
    conversation_members: [{ conversation_id: 'media-room-11', user_id: 'media-user-11', role: 'member' }],
    messages: [],
    message_attachments: [],
    user_settings: []
  };
  await signIn(page, seed);
  await page.locator('#conversationList .conv').click();
  await expect(page.locator('#fileBtn')).toBeEnabled();
  await page.locator('#fileInput').setInputFiles({
    name: 'guide.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4 mock document')
  });
  await expect.poll(async () => page.evaluate(() => ({
    messages: window.__KROVEX_MOCK_STATE__.messages.length,
    attachments: window.__KROVEX_MOCK_STATE__.message_attachments.length,
    uploads: window.__KROVEX_MOCK_STATE__.uploadedFiles.length
  }))).toEqual({ messages: 1, attachments: 1, uploads: 1 });

  const state = await page.evaluate(() => ({
    message: window.__KROVEX_MOCK_STATE__.messages[0],
    attachment: window.__KROVEX_MOCK_STATE__.message_attachments[0],
    upload: window.__KROVEX_MOCK_STATE__.uploadedFiles[0]
  }));
  expect(state.message.metadata.storage_path).toBe(state.upload.path);
  expect(state.attachment.storage_path).toBe(state.upload.path);
  expect(state.attachment.message_id).toBe(state.message.id);
  expect(state.upload.bucket).toBe('krovex-chat-files');
  expect(state.upload.name).toBe('guide.pdf');
});


test('M7 — storage upload failure creates no message or stored object', async ({ page }) => {
  const seed = {
    currentUser: { id: 'media-user-12', email: 'media12@example.test' },
    profiles: [{ id: 'media-user-12', username: 'mediauser12', full_name: 'کاربر بارگذاری' }],
    conversations: [{ id: 'media-room-12', kind: 'direct', title: 'گفتگوی خطای بارگذاری' }],
    conversation_members: [{ conversation_id: 'media-room-12', user_id: 'media-user-12', role: 'member' }],
    messages: [], message_attachments: [], user_settings: [], failUpload: true
  };
  await signIn(page, seed);
  await page.locator('#conversationList .conv').click();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#fileInput').setInputFiles({
    name: 'upload-fail.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF mock')
  });
  await expect.poll(async () => page.evaluate(() => ({
    messages: window.__KROVEX_MOCK_STATE__.messages.length,
    uploads: window.__KROVEX_MOCK_STATE__.uploadedFiles.length
  }))).toEqual({ messages: 0, uploads: 0 });
});

test('M7 — message insert failure removes the uploaded object', async ({ page }) => {
  const seed = {
    currentUser: { id: 'media-user-13', email: 'media13@example.test' },
    profiles: [{ id: 'media-user-13', username: 'mediauser13', full_name: 'کاربر پاکسازی' }],
    conversations: [{ id: 'media-room-13', kind: 'direct', title: 'گفتگوی پاکسازی' }],
    conversation_members: [{ conversation_id: 'media-room-13', user_id: 'media-user-13', role: 'member' }],
    messages: [], message_attachments: [], user_settings: [], failMessageInsert: true
  };
  await signIn(page, seed);
  await page.locator('#conversationList .conv').click();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#fileInput').setInputFiles({
    name: 'message-fail.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF mock')
  });
  await expect.poll(async () => page.evaluate(() => ({
    messages: window.__KROVEX_MOCK_STATE__.messages.length,
    uploads: window.__KROVEX_MOCK_STATE__.uploadedFiles.length
  }))).toEqual({ messages: 0, uploads: 0 });
});

test('M7 — attachment index failure does not delete an already-sent file', async ({ page }) => {
  const seed = {
    currentUser: { id: 'media-user-14', email: 'media14@example.test' },
    profiles: [{ id: 'media-user-14', username: 'mediauser14', full_name: 'کاربر پیوست' }],
    conversations: [{ id: 'media-room-14', kind: 'direct', title: 'گفتگوی پیوست' }],
    conversation_members: [{ conversation_id: 'media-room-14', user_id: 'media-user-14', role: 'member' }],
    messages: [], message_attachments: [], user_settings: [], failAttachmentInsert: true
  };
  await signIn(page, seed);
  await page.locator('#conversationList .conv').click();
  await page.locator('#fileInput').setInputFiles({
    name: 'index-fail.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF mock')
  });
  await expect.poll(async () => page.evaluate(() => ({
    messages: window.__KROVEX_MOCK_STATE__.messages.length,
    uploads: window.__KROVEX_MOCK_STATE__.uploadedFiles.length,
    attachments: window.__KROVEX_MOCK_STATE__.message_attachments.length
  }))).toEqual({ messages: 1, uploads: 1, attachments: 0 });
});


test('M7 — authenticated member can send a text message into an existing direct conversation', async ({ page }) => {
  const seed = {
    currentUser: { id: 'sender-user-21', email: 'sender21@example.test' },
    profiles: [
      { id: 'sender-user-21', username: 'sender21', full_name: 'فرستنده آزمایشی' },
      { id: 'receiver-user-21', username: 'receiver21', full_name: 'گیرنده آزمایشی' }
    ],
    conversations: [{ id: 'direct-room-21', kind: 'direct', title: 'گفتگوی دو نفره آزمایشی' }],
    conversation_members: [
      { conversation_id: 'direct-room-21', user_id: 'sender-user-21', role: 'member' },
      { conversation_id: 'direct-room-21', user_id: 'receiver-user-21', role: 'member' }
    ],
    messages: [],
    message_attachments: [],
    user_settings: []
  };

  await signIn(page, seed);
  await page.locator('#conversationList .conv').click();
  await expect(page.locator('#messageInput')).toBeEnabled();
  await page.locator('#messageInput').fill('پیام آزمایشی از فرستنده به گیرنده');
  await page.locator('#sendBtn').click();

  await expect(page.locator('#feed .bubble.mine')).toContainText('پیام آزمایشی از فرستنده به گیرنده');
  await expect.poll(async () => page.evaluate(() => window.__KROVEX_MOCK_STATE__.messages.length)).toBe(1);

  const saved = await page.evaluate(() => window.__KROVEX_MOCK_STATE__.messages[0]);
  expect(saved.conversation_id).toBe('direct-room-21');
  expect(saved.sender_id).toBe('sender-user-21');
  expect(saved.body).toBe('پیام آزمایشی از فرستنده به گیرنده');
  expect(seed.conversation_members.some(member =>
    member.conversation_id === saved.conversation_id && member.user_id === 'receiver-user-21'
  )).toBe(true);
});


test('M7 — Realtime INSERT event from the other member appears in the open conversation', async ({ page }) => {
  const seed = {
    currentUser: { id: 'receiver-user-22', email: 'receiver22@example.test' },
    profiles: [
      { id: 'sender-user-22', username: 'sender22', full_name: 'فرستنده دیگر' },
      { id: 'receiver-user-22', username: 'receiver22', full_name: 'گیرنده آزمایشی' }
    ],
    conversations: [{ id: 'direct-room-22', kind: 'direct', title: 'گفتگوی دریافت زنده' }],
    conversation_members: [
      { conversation_id: 'direct-room-22', user_id: 'sender-user-22', role: 'member' },
      { conversation_id: 'direct-room-22', user_id: 'receiver-user-22', role: 'member' }
    ],
    messages: [],
    message_attachments: [],
    user_settings: []
  };

  await signIn(page, seed);
  await page.locator('#conversationList .conv').click();
  await expect(page.locator('#chatSub')).toContainText('اتصال زنده');

  // The mock exposes a deliberate event injector; this tests the app callback/UI,
  // not Supabase transport, authorization, or delivery between real accounts.
  await page.evaluate(() => {
    const channel = window.__KROVEX_MOCK_CHANNELS__.find(item => item.name === 'messages-direct-room-22');
    if (!channel) throw new Error('Expected conversation Realtime channel was not created');
    channel.__emit({ new: {
      id: 'realtime-message-22',
      conversation_id: 'direct-room-22',
      sender_id: 'sender-user-22',
      body: 'پیام دریافتی زنده از کاربر دیگر',
      kind: 'text',
      created_at: '2026-12-24T11:00:00.000Z',
      metadata: {}
    }});
  });

  await expect(page.locator('#feed .bubble:not(.mine)')).toContainText('پیام دریافتی زنده از کاربر دیگر');
  await expect(page.locator('#feed .bubble.mine')).toHaveCount(0);
});
