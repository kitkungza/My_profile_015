const fs = require('fs');
const assert = require('assert');

console.log('Testing งานที่ 12: เพิ่มเมนูสมัครสมาชิกด้วย HTML Form...');

const indexHtml = fs.readFileSync('index.html', 'utf8');
const registerHtml = fs.readFileSync('register.html', 'utf8');
const css = fs.readFileSync('style.css', 'utf8');
const js = fs.readFileSync('script.js', 'utf8');

// -------------------------------------------------------------
// ส่วนที่ 1: เมนูสมัครสมาชิกใน Navigation ของเว็บไซต์เดิม
// -------------------------------------------------------------
assert(indexHtml.includes('href="register.html"'), 'index.html must link to register.html');
assert(indexHtml.includes('class="nav-link nav-link-register"'), 'index.html nav must contain register link');
assert(indexHtml.includes('สมัครสมาชิก'), 'index.html must display สมัครสมาชิก menu');

// -------------------------------------------------------------
// ส่วนที่ 2: แบบฟอร์มสมัครสมาชิกครบทั้ง 8 รายการ
// -------------------------------------------------------------
assert(registerHtml.includes('<form'), 'register.html must use <form>');
assert(!registerHtml.includes('novalidate'), 'registerForm must NOT disable native HTML5 validation with novalidate');
assert(registerHtml.includes('id="registerForm"'), 'register.html must have #registerForm');

// 1. ชื่อ-นามสกุล (text)
assert(registerHtml.includes('type="text"') && registerHtml.includes('id="regFullName"'), 'Must have text input for ชื่อ-นามสกุล');
// 2. อีเมล (email)
assert(registerHtml.includes('type="email"') && registerHtml.includes('id="regEmail"'), 'Must have email input');
// 3. รหัสผ่าน (password)
assert(registerHtml.includes('type="password"') && registerHtml.includes('id="regPassword"'), 'Must have password input');
// 4. เบอร์โทรศัพท์ (tel)
assert(registerHtml.includes('type="tel"') && registerHtml.includes('id="regPhone"'), 'Must have tel input');
// 5. วันเดือนปีเกิด (date)
assert(registerHtml.includes('type="date"') && registerHtml.includes('id="regBirthdate"'), 'Must have date input');
// 6. เพศ (radio)
assert(registerHtml.includes('type="radio"') && registerHtml.includes('name="gender"'), 'Must have radio inputs for เพศ');
// 7. งานอดิเรก (checkbox)
assert(registerHtml.includes('type="checkbox"') && registerHtml.includes('name="hobbies"'), 'Must have checkbox inputs for งานอดิเรก');
// 8. ระดับการศึกษา (select และ option)
assert(registerHtml.includes('<select') && registerHtml.includes('id="regEducation"') && registerHtml.includes('<option'), 'Must have select and option for ระดับการศึกษา');

// -------------------------------------------------------------
// ส่วนที่ 3: องค์ประกอบและคุณสมบัติของ Form
// -------------------------------------------------------------
assert(registerHtml.includes('<label for="regFullName"'), 'Must use <label for="...">');
assert(registerHtml.includes('placeholder="'), 'Must include placeholder attributes');
assert(registerHtml.includes('required'), 'Must include required attributes');
assert(registerHtml.includes('type="submit"'), 'Must include submit button');
assert(registerHtml.includes('type="reset"'), 'Must include reset button');

// -------------------------------------------------------------
// CSS & JS Integration
// -------------------------------------------------------------
assert(css.includes('.register-form'), 'style.css must define .register-form');
assert(css.includes('.nav-link-register'), 'style.css must define .nav-link-register');
assert(css.includes('.choice-card'), 'style.css must define .choice-card');
assert(css.includes('body.light-mode .register-form'), 'style.css must define light-mode overrides for register form');

assert(js.includes('function initRegisterForm'), 'script.js must define initRegisterForm');
assert(js.includes('initRegisterForm();'), 'script.js must call initRegisterForm() in bootApplication');

// -------------------------------------------------------------
// Iconify.design Web Component Verification
// -------------------------------------------------------------
assert(indexHtml.includes('code.iconify.design/iconify-icon'), 'index.html must load Iconify Web Component');
assert(registerHtml.includes('code.iconify.design/iconify-icon'), 'register.html must load Iconify Web Component');
assert(indexHtml.includes('<iconify-icon'), 'index.html must use <iconify-icon>');
assert(registerHtml.includes('<iconify-icon'), 'register.html must use <iconify-icon>');

const forbiddenEmojis = ['🌙', '🔊', '👤', '✉️', '🔒', '📱', '📅', '🎓', '💻', '🎮', '📚', '🎵', '⚽', '✨', '🔍', '🚀', '👋', '🌱'];
for (const emoji of forbiddenEmojis) {
  assert(!indexHtml.includes(emoji), `index.html should not contain raw emoji: ${emoji}`);
  assert(!registerHtml.includes(emoji), `register.html should not contain raw emoji: ${emoji}`);
}

console.log('✔ งานที่ 12 & Iconify: ALL REGISTER FORM & ICONIFY TESTS PASSED!');
