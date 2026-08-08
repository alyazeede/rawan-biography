const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

// Lightweight gate for static hosting. The password itself is not stored in
// source; only its SHA-256 digest is compared in the browser. This improves
// casual privacy but is not a substitute for server-side authentication.
const ACCESS_DIGEST = "02566024d269a4af161de86add122f2890ccb6aacc04bfe268e9d209d67b4e68";
const accessForm = $("#accessForm");
const accessPassword = $("#accessPassword");
const accessError = $("#accessError");
const revealPassword = $("#passwordReveal");
const lockSite = $("#lockSite");

async function digestText(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

function focusGate() {
  requestAnimationFrame(() => accessPassword.focus());
}

if (document.documentElement.classList.contains("site-locked")) focusGate();

accessForm.addEventListener("submit", async event => {
  event.preventDefault();
  accessError.textContent = "";
  const submit = accessForm.querySelector("button[type='submit']");
  submit.disabled = true;
  try {
    const candidate = await digestText(accessPassword.value);
    if (candidate !== ACCESS_DIGEST) {
      accessError.textContent = "كلمة المرور غير صحيحة. حاول مرة أخرى.";
      accessPassword.select();
      return;
    }
    sessionStorage.setItem("rawan-access", "granted");
    document.documentElement.classList.remove("site-locked");
    accessPassword.value = "";
    scrollTo({ top: 0, behavior: "instant" });
  } catch (error) {
    accessError.textContent = "تعذر التحقق في هذا المتصفح. افتح الموقع عبر HTTPS أو خادم محلي.";
  } finally {
    submit.disabled = false;
  }
});

revealPassword.addEventListener("click", () => {
  const reveal = accessPassword.type === "password";
  accessPassword.type = reveal ? "text" : "password";
  revealPassword.textContent = reveal ? "إخفاء" : "إظهار";
  revealPassword.setAttribute("aria-label", reveal ? "إخفاء كلمة المرور" : "إظهار كلمة المرور");
  accessPassword.focus();
});

lockSite.addEventListener("click", () => {
  sessionStorage.removeItem("rawan-access");
  document.documentElement.classList.add("site-locked");
  accessError.textContent = "";
  focusGate();
});

// Reading progress and compact header state.
const progressBar = $("#progressBar");
const header = $(".site-header");
function updateScrollUI() {
  const max = document.documentElement.scrollHeight - innerHeight;
  progressBar.style.width = `${max > 0 ? (scrollY / max) * 100 : 0}%`;
  header.classList.toggle("scrolled", scrollY > 16);
}
addEventListener("scroll", updateScrollUI, { passive: true });
updateScrollUI();

// Mobile navigation.
const navToggle = $("#navToggle");
const nav = $("#mainNav");
navToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(open));
});
$$('#mainNav a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  navToggle.setAttribute('aria-expanded', 'false');
}));

// Theme persistence.
const themeToggle = $("#themeToggle");
const savedTheme = localStorage.getItem("rawan-theme");
if (savedTheme === "dark") document.body.classList.add("dark");
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("rawan-theme", document.body.classList.contains("dark") ? "dark" : "light");
});

// Reveal on entry.
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: .1, rootMargin: "0px 0px -35px" });
$$('.reveal').forEach(el => revealObserver.observe(el));

// Counters animate only when the archive ribbon first enters view.
const ribbon = $('.archive-ribbon');
const counterObserver = new IntersectionObserver(entries => {
  if (!entries[0].isIntersecting) return;
  $$('.counter').forEach(counter => {
    const target = Number(counter.dataset.target);
    const start = performance.now();
    const duration = 1200;
    function tick(now) {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      counter.textContent = Math.round(target * eased).toLocaleString('ar-OM');
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
  counterObserver.disconnect();
}, { threshold: .35 });
counterObserver.observe(ribbon);

// Article category filter.
$$('.filter').forEach(button => button.addEventListener('click', () => {
  $$('.filter').forEach(item => item.classList.remove('active'));
  button.classList.add('active');
  const category = button.dataset.filter;
  $$('.article-row').forEach(row => {
    row.hidden = category !== 'all' && row.dataset.category !== category;
  });
}));

// Theme constellation explanations.
const themeCopy = {
  fear: ['الخوف', 'يظهر بوصفه فكرة تنطبع مبكرًا، ثم عقبة يمكن حملها إلى جانبنا ونحن نكمل الطريق. [RAWAN-0057, 0298—0304]'],
  self: ['صورة الذات', 'يربط الغلاف بين الكلمات المؤذية في الطفولة وتكوين صور غير حقيقية عن القيمة والاستحقاق.'],
  childhood: ['الطفولة', 'ليست خلفية زمنية فحسب؛ إنها نقطة بدء معلنة لفهم أثر اللغة والخوف وتشكّل الذات.'],
  perfection: ['المثالية', 'تظهر في عنوان «ضحية المثالية» وتتقاطع مع نقد الصورة الكاملة وما تعرضه المنصات الاجتماعية.'],
  meaning: ['المعنى', 'يتحول إلى سؤال صحفي مباشر: كيف ينقذنا من الضياع، وكيف ترتبط القيم بالرضا؟'],
  voice: ['الصوت والتعبير', 'يمتد من سؤال المقال «هل لديك صوت؟» إلى خبرة المناظرة أمام الجمهور.'],
  society: ['الفرد والمجتمع', 'تتكرر مساءلة الأحكام الجاهزة والصور التي يفرضها المحيط على الفرد، دون اختزال المجتمع في خصم واحد.'],
  moment: ['عيش اللحظة', 'يقابل سجل الإنجازات خطاب يجعل رحلة السعي أهم من نقطة الوصول والدعم جزءًا من النجاح.'],
  reader: ['القارئ والكاتب', 'حفظ آراء القراء يجعل التلقي جزءًا من حياة الكتاب، بما فيه المديح والملاحظات التي تطلب توسعًا أو وضوحًا.']
};
const explainer = $('#themeExplainer');
$$('.theme-node').forEach(node => node.addEventListener('click', () => {
  $$('.theme-node').forEach(item => item.classList.remove('active'));
  node.classList.add('active');
  const [title, text] = themeCopy[node.dataset.theme];
  explainer.innerHTML = `<small>موضوع متكرر</small><h3>${title}</h3><p>${text}</p>`;
}));

// Lightbox for the full cover.
const lightbox = $('#lightbox');
const lightboxImage = $('#lightboxImage');
$$('[data-lightbox]').forEach(button => button.addEventListener('click', () => {
  lightboxImage.src = button.dataset.lightbox;
  lightbox.showModal();
}));
$('#lightboxClose').addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', event => {
  if (event.target === lightbox) lightbox.close();
});

// Scroll-spy marks the section currently occupying the viewport.
const navLinks = $$('#mainNav a');
const sections = navLinks.map(link => $(link.getAttribute('href'))).filter(Boolean);
const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`));
  });
}, { threshold: .22, rootMargin: '-10% 0px -60%' });
sections.forEach(section => sectionObserver.observe(section));
