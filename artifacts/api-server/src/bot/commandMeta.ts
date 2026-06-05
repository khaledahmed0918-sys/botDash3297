export interface CommandMeta {
  name: string;
  category: string;
  desc: string;
}

export const COMMAND_META: Record<string, Omit<CommandMeta, "name">> = {
  // ─── معلومات ───────────────────────────────────────────────
  ping:         { category: "معلومات", desc: "قياس سرعة استجابة البوت" },
  user:         { category: "معلومات", desc: "عرض معلومات عضو" },
  avatar:       { category: "معلومات", desc: "عرض أفتار عضو" },
  banner:       { category: "معلومات", desc: "عرض بانر عضو" },
  infoserver:   { category: "معلومات", desc: "معلومات تفصيلية عن السيرفر" },
  avatarserver: { category: "معلومات", desc: "عرض أفتار السيرفر" },
  bannerserver: { category: "معلومات", desc: "عرض بانر السيرفر" },
  inchannel:    { category: "معلومات", desc: "عرض معلومات قناة" },
  inrole:       { category: "معلومات", desc: "عرض أعضاء رتبة معينة" },
  inadmi:       { category: "معلومات", desc: "قائمة المشرفين" },
  first:        { category: "معلومات", desc: "عرض أول رسالة في القناة" },
  chwee:        { category: "معلومات", desc: "إحصاء رسائل عضو بتاريخ" },
  check:        { category: "معلومات", desc: "التحقق من رتب عضو" },
  adminlist:    { category: "معلومات", desc: "قائمة المشرفين بالسيرفر" },

  // ─── إشراف ─────────────────────────────────────────────────
  ban:          { category: "إشراف", desc: "حظر عضو من السيرفر" },
  unban:        { category: "إشراف", desc: "فك حظر عضو" },
  unbanall:     { category: "إشراف", desc: "فك حظر جميع الأعضاء" },
  allbans:      { category: "إشراف", desc: "عرض قائمة المحظورين" },
  kick:         { category: "إشراف", desc: "طرد عضو من السيرفر" },
  timeout:      { category: "إشراف", desc: "إسكات مؤقت لعضو" },
  untimeout:    { category: "إشراف", desc: "فك الإسكات المؤقت" },
  mute:         { category: "إشراف", desc: "ميوت كتابي لعضو" },
  unmute:       { category: "إشراف", desc: "فك الميوت الكتابي" },
  vmute:        { category: "إشراف", desc: "ميوت صوتي لعضو" },
  vunmute:      { category: "إشراف", desc: "فك الميوت الصوتي" },
  warn:         { category: "إشراف", desc: "إعطاء تحذير لعضو" },
  removewarn:   { category: "إشراف", desc: "حذف تحذير محدد" },
  "warn-list":  { category: "إشراف", desc: "عرض تحذيرات عضو" },
  allwarnings:  { category: "إشراف", desc: "عرض جميع التحذيرات" },
  clear:        { category: "إشراف", desc: "حذف عدد من الرسائل" },
  prison:       { category: "إشراف", desc: "سجن عضو (تقييد)" },
  unprison:     { category: "إشراف", desc: "إخراج عضو من السجن" },
  myprison:     { category: "إشراف", desc: "عرض المسجونين الحاليين" },

  // ─── قنوات / صوتي ──────────────────────────────────────────
  say:          { category: "قنوات", desc: "إرسال رسالة من البوت" },
  send:         { category: "قنوات", desc: "إرسال رسالة خاصة لعضو" },
  setnick:      { category: "قنوات", desc: "تغيير نيك نيم عضو" },
  move:         { category: "قنوات", desc: "نقل عضو لقناة صوتية" },
  moveme:       { category: "قنوات", desc: "نقل نفسك لقناة صوتية" },
  vkick:        { category: "قنوات", desc: "طرد عضو من القناة الصوتية" },
  lock:         { category: "قنوات", desc: "قفل قناة نصية" },
  unlock:       { category: "قنوات", desc: "فتح قناة نصية" },
  show:         { category: "قنوات", desc: "إظهار قناة مخفية" },
  hide:         { category: "قنوات", desc: "إخفاء قناة" },
  slowmode:     { category: "قنوات", desc: "تفعيل وضع السلو مود" },
  callow:       { category: "قنوات", desc: "منح صلاحية دخول القناة الصوتية" },
  cdeny:        { category: "قنوات", desc: "سحب صلاحية دخول القناة الصوتية" },
  chide:        { category: "قنوات", desc: "إخفاء قناة صوتية عن عضو" },
  cunhide:      { category: "قنوات", desc: "إظهار قناة صوتية لعضو" },

  // ─── رتب ───────────────────────────────────────────────────
  role:           { category: "رتب", desc: "إعطاء رتبة لعضو" },
  "remove-role":  { category: "رتب", desc: "سحب رتبة من عضو" },
  roleall:        { category: "رتب", desc: "إعطاء رتبة لجميع الأعضاء" },
  createrole:     { category: "رتب", desc: "إنشاء رتبة جديدة" },
  saurole:        { category: "رتب", desc: "تعيين رتبة الانضمام التلقائي" },
  colorrole:      { category: "رتب", desc: "تعيين لون لرتبة" },
  srole:          { category: "رتب", desc: "إضافة رتبة خاصة لعضو" },
  dsrole:         { category: "رتب", desc: "حذف رتبة خاصة من عضو" },
  myrole:         { category: "رتب", desc: "عرض رتبك الخاصة" },
  irole:          { category: "رتب", desc: "معلومات عن رتبة" },
  rooms:          { category: "رتب", desc: "إدارة غرف الرتب" },

  // ─── ألوان ─────────────────────────────────────────────────
  colors:   { category: "ألوان", desc: "عرض قائمة الألوان المتاحة" },
  color:    { category: "ألوان", desc: "اختيار لون لنفسك" },
  ctcolor:  { category: "ألوان", desc: "إنشاء لون جديد" },
  igcolor:  { category: "ألوان", desc: "تجاهل لون معين" },
  toggleco: { category: "ألوان", desc: "تفعيل/تعطيل نظام الألوان" },
  addco:    { category: "ألوان", desc: "إضافة لون للقائمة" },

  // ─── دعوات ─────────────────────────────────────────────────
  invites:      { category: "دعوات", desc: "عرض إحصائيات دعوات عضو" },
  "top-invites": { category: "دعوات", desc: "أكثر الأعضاء دعوةً" },
  link:         { category: "دعوات", desc: "إنشاء رابط دعوة" },

  // ─── نسخ احتياطي ───────────────────────────────────────────
  backup:  { category: "نسخ احتياطي", desc: "إنشاء نسخة احتياطية للسيرفر" },
  restore: { category: "نسخ احتياطي", desc: "استعادة نسخة احتياطية" },

  // ─── تذاكر ─────────────────────────────────────────────────
  admin:     { category: "تذاكر", desc: "لوحة إدارة التذاكر" },
  tsettings: { category: "تذاكر", desc: "إعدادات نظام التذاكر" },
  add:       { category: "تذاكر", desc: "إضافة عضو لتذكرة مفتوحة" },
  remove:    { category: "تذاكر", desc: "إزالة عضو من تذكرة" },
  close:     { category: "تذاكر", desc: "إغلاق تذكرة" },
  tblock:    { category: "تذاكر", desc: "حظر عضو من التذاكر" },
  tblocked:  { category: "تذاكر", desc: "قائمة المحظورين من التذاكر" },
  tclaim:    { category: "تذاكر", desc: "استلام تذكرة" },
  ptick:     { category: "تذاكر", desc: "عرض إحصاءات تذاكر عضو" },
  upoints:   { category: "تذاكر", desc: "تحديث نقاط التذاكر" },
  dlpoints:  { category: "تذاكر", desc: "حذف نقاط تذاكر عضو" },
  apoints:   { category: "تذاكر", desc: "إضافة نقاط لعضو" },

  // ─── إعدادات ───────────────────────────────────────────────
  setprefix:          { category: "إعدادات", desc: "تغيير البريفيكس" },
  antispam:           { category: "إعدادات", desc: "تفعيل/تعطيل حماية السبام" },
  antilink:           { category: "إعدادات", desc: "تفعيل/تعطيل حماية الروابط" },
  antibot:            { category: "إعدادات", desc: "تفعيل/تعطيل حماية البوتات" },
  antigif:            { category: "إعدادات", desc: "تفعيل/تعطيل حماية GIF" },
  antiservera:        { category: "إعدادات", desc: "حماية أفتار السيرفر" },
  antiservern:        { category: "إعدادات", desc: "حماية اسم السيرفر" },
  togpro:             { category: "إعدادات", desc: "تبديل وضع الحماية الكاملة" },
  aprot:              { category: "إعدادات", desc: "إضافة عضو لقائمة الحماية" },
  dprot:              { category: "إعدادات", desc: "حذف عضو من قائمة الحماية" },
  liprot:             { category: "إعدادات", desc: "قائمة المستثنين من الحماية" },
  sloprot:            { category: "إعدادات", desc: "إعداد قناة سجل الحماية" },
  word:               { category: "إعدادات", desc: "إضافة كلمة محظورة" },
  listword:           { category: "إعدادات", desc: "قائمة الكلمات المحظورة" },
  setlimit:           { category: "إعدادات", desc: "تعيين حد للأوامر" },
  "channel-wlc":      { category: "إعدادات", desc: "تعيين قناة الترحيب" },
  "toggle-wlc":       { category: "إعدادات", desc: "تفعيل/تعطيل الترحيب" },
  "message-c":        { category: "إعدادات", desc: "تعيين رسالة الترحيب" },
  "img-wlc":          { category: "إعدادات", desc: "تعيين صورة الترحيب" },
  "dl-wlc":           { category: "إعدادات", desc: "حذف صورة الترحيب" },
  "edit-wlc":         { category: "إعدادات", desc: "تعديل إعدادات الترحيب" },
  t:                  { category: "إعدادات", desc: "عرض إعدادات السيرفر" },
  stchannel:          { category: "إعدادات", desc: "تعيين قناة الإحصائيات" },
  srect:              { category: "إعدادات", desc: "إضافة قناة ردود تلقائية" },
  drect:              { category: "إعدادات", desc: "حذف قناة ردود تلقائية" },
  sline:              { category: "إعدادات", desc: "إضافة رد تلقائي" },
  dline:              { category: "إعدادات", desc: "حذف رد تلقائي" },
  imgsys:             { category: "إعدادات", desc: "تفعيل نظام الصور الفقط" },
  simg:               { category: "إعدادات", desc: "إضافة قناة صور فقط" },
  dimg:               { category: "إعدادات", desc: "حذف قناة صور فقط" },
  dsimg:              { category: "إعدادات", desc: "حذف جميع قنوات الصور" },
  listimg:            { category: "إعدادات", desc: "قائمة قنوات الصور" },
  reactrole:          { category: "إعدادات", desc: "إضافة React-to-Role" },
  rereactr:           { category: "إعدادات", desc: "حذف React-to-Role" },
  cut:                { category: "إعدادات", desc: "إضافة اختصار لأمر" },
  listcut:            { category: "إعدادات", desc: "قائمة الاختصارات" },
  recut:              { category: "إعدادات", desc: "حذف اختصار" },
  removeAllShortcuts: { category: "إعدادات", desc: "حذف جميع الاختصارات" },
  prisonrole:         { category: "إعدادات", desc: "تعيين رتبة السجن" },
  pcrole:             { category: "إعدادات", desc: "تعيين رتبة قناة السجن" },
  prisonlog:          { category: "إعدادات", desc: "تعيين قناة سجل السجن" },
  sethere:            { category: "إعدادات", desc: "تعيين رتبة الـ here" },
  here:               { category: "إعدادات", desc: "نداء رتبة الـ here" },
  setimage:           { category: "إعدادات", desc: "تعيين رتبة الصور" },
  image:              { category: "إعدادات", desc: "تفعيل/تعطيل إرسال الصور" },
  setscreen:          { category: "إعدادات", desc: "تعيين رتبة الشاشة" },
  screen:             { category: "إعدادات", desc: "تفعيل/تعطيل مشاركة الشاشة" },
  log:                { category: "إعدادات", desc: "إعداد قنوات السجلات" },
  mutelog:            { category: "إعدادات", desc: "تعيين قناة سجل الميوت" },
  vip:                { category: "إعدادات", desc: "إعدادات البوت المتقدمة" },
  owneradd:           { category: "إعدادات", desc: "إضافة مالك للبوت" },
  ownerremove:        { category: "إعدادات", desc: "إزالة مالك من البوت" },
  ownerlist:          { category: "إعدادات", desc: "قائمة مالكي البوت" },
  allow:              { category: "إعدادات", desc: "منح صلاحية أمر لعضو/رتبة" },
  allowlist:          { category: "إعدادات", desc: "قائمة صلاحيات الأوامر" },
  subscription:       { category: "إعدادات", desc: "عرض معلومات الاشتراك" },

  // ─── متنوع ─────────────────────────────────────────────────
  top:     { category: "متنوع", desc: "أكثر الأعضاء نشاطاً" },
  addj:    { category: "متنوع", desc: "إضافة دعوة يدوية" },
  sticker: { category: "متنوع", desc: "إرسال ستيكر" },
};

export function getAllCommandMeta(registeredNames: string[]): CommandMeta[] {
  const result: CommandMeta[] = [];
  for (const name of registeredNames) {
    const meta = COMMAND_META[name];
    result.push({
      name,
      category: meta?.category ?? "أخرى",
      desc: meta?.desc ?? "",
    });
  }
  return result.sort((a, b) => a.category.localeCompare(b.category, "ar") || a.name.localeCompare(b.name));
}
