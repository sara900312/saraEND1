#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 بدء عملية البناء للإنتاج...\n');

// 1. بناء المشروع
console.log('📦 بناء المشروع...');
try {
  execSync('npm run build', { stdio: 'inherit' });
  console.log('✅ تم بناء المشروع بنجاح\n');
} catch (error) {
  console.error('❌ فشل في بناء المشروع:', error.message);
  process.exit(1);
}

// 2. إنشاء ملفات SPA routing في مجلد dist
const distPath = path.join(process.cwd(), 'dist');

// ملف .htaccess لخوادم Apache
const htaccessContent = `Options -MultiViews
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteRule ^ index.html [QSA,L]`;

const htaccessPath = path.join(distPath, '.htaccess');
fs.writeFileSync(htaccessPath, htaccessContent);
console.log('✅ تم إنشاء .htaccess للخوادم Apache');

// ملف _redirects لـ Netlify
const redirectsContent = '/*    /index.html   200';
const redirectsPath = path.join(distPath, '_redirects');
fs.writeFileSync(redirectsPath, redirectsContent);
console.log('✅ تم إنشاء _redirects لـ Netlify');

// ملف vercel.json لـ Vercel
const vercelConfig = {
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
};
const vercelPath = path.join(distPath, 'vercel.json');
fs.writeFileSync(vercelPath, JSON.stringify(vercelConfig, null, 2));
console.log('✅ تم إنشاء vercel.json لـ Vercel');

// ملف netlify.toml لـ Netlify
const netlifyConfig = `[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200`;
const netlifyPath = path.join(distPath, 'netlify.toml');
fs.writeFileSync(netlifyPath, netlifyConfig);
console.log('✅ تم إنشاء netlify.toml لـ Netlify');

// 3. فحص الملفات المطلوبة
console.log('\n🔍 فحص الملفات المطلوبة...');
const requiredFiles = [
  'index.html',
  '.htaccess',
  '_redirects',
  'vercel.json',
  'netlify.toml'
];

let allFilesExist = true;
requiredFiles.forEach(file => {
  const filePath = path.join(distPath, file);
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} مفقود`);
    allFilesExist = false;
  }
});

// 4. فحص مجلد assets
const assetsPath = path.join(distPath, 'assets');
if (fs.existsSync(assetsPath)) {
  const assetFiles = fs.readdirSync(assetsPath);
  console.log(`✅ assets/ (${assetFiles.length} ملف)`);
} else {
  console.log('❌ مجلد assets مفقود');
  allFilesExist = false;
}

// 5. إنشاء ملف إرشادات النشر
const deploymentInstructions = `# إرشادات النشر 📋

## الملفات المطلوبة للنشر:
- index.html (الملف الرئيسي)
- مجلد assets/ (جميع ملفات CSS, JS, والصور)
- .htaccess (لخوادم Apache مثل Hostinger)
- _redirects (لـ Netlify)
- vercel.json (لـ Vercel)
- netlify.toml (لـ Netlify بديل)

## للنشر على Hostinger:
1. ارفع جميع الملفات من مجلد dist/ إلى root المواقع
2. تأكد من وجود .htaccess في المجلد الرئيسي
3. أضف متغيرات البيئة في لوحة التحكم:
   - VITE_SUPABASE_URL=https://wkzjovhlljeaqzoytpeb.supabase.co
   - VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   - VITE_SUPABASE_EDGE_FUNCTIONS_BASE=https://wkzjovhlljeaqzoytpeb.supabase.co/functions/v1

## للتحقق من عمل الإشعارات:
1. افتح Developer Tools (F12)
2. ابحث عن رسالة: "🔧 Supabase Environment"
3. ابحث عن رسالة: "✅ Supabase connection test successful"
4. سجل دخول كمتجر وراقب Console للإشعارات

## حل المشاكل:
- إذا لم تعمل الإشعارات: تحقق من Console للأخطاء
- إذا ظهرت "صفحة غير موجودة": تأكد من .htaccess
- إذا فشل Real-time: سيعمل Polling تلقائياً كل 30 ثانية

تاريخ البناء: ${new Date().toLocaleString('ar-SA')}
`;

const instructionsPath = path.join(distPath, 'DEPLOYMENT_INSTRUCTIONS.txt');
fs.writeFileSync(instructionsPath, deploymentInstructions);
console.log('✅ تم إنشاء ملف إرشادات النشر');

// 6. النتيجة النهائية
console.log('\n' + '='.repeat(50));
if (allFilesExist) {
  console.log('🎉 تم إعداد المشروع للنشر بنجاح!');
  console.log('\n📂 ملفات النشر موجودة في: dist/');
  console.log('\n📋 الخطوات التالية:');
  console.log('1. ارفع محتويات مجلد dist/ إلى الاستضافة');
  console.log('2. أضف متغيرات البيئة في لوحة التحكم');
  console.log('3. تأكد من تفعيل SSL (HTTPS)');
  console.log('4. اقرأ ملف DEPLOYMENT_INSTRUCTIONS.txt للتفاصيل');
} else {
  console.log('❌ هناك ملفات مفقودة. تحقق من عملية البناء.');
  process.exit(1);
}

console.log('='.repeat(50));
