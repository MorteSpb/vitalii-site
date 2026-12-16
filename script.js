/* ============================================================
   ЛОГИКА САЙТА (чистый JavaScript, без библиотек)
   ------------------------------------------------------------
   Что здесь есть:
     1. Переключатель тёмной / светлой темы (запоминается в браузере)
     2. Мобильное меню (бургер)
     3. Появление блоков при прокрутке
     4. Подсветка активного пункта меню
     5. Тень у шапки при прокрутке
     6. Скрытие фото, если файла photo.jpg нет
     7. Текущий год в подвале
   ============================================================ */

(function () {
  'use strict';

  /* ---------- 1. ТЕМА ---------- */
  // Тема хранится в localStorage под ключом 'theme'.
  // Если пользователь ничего не выбирал — берём системную настройку.
  var root = document.documentElement;
  var themeToggle = document.getElementById('themeToggle');

  var savedTheme = null;
  try { savedTheme = localStorage.getItem('theme'); } catch (e) { /* приватный режим */ }

  if (savedTheme) {
    root.setAttribute('data-theme', savedTheme);
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    root.setAttribute('data-theme', 'light');
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* игнорируем */ }
    });
  }

  /* ---------- 2. МОБИЛЬНОЕ МЕНЮ ---------- */
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');

  function closeMenu() {
    if (!nav || !burger) return;
    nav.classList.remove('is-open');
    burger.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
  }

  if (burger && nav) {
    burger.addEventListener('click', function () {
      var opened = nav.classList.toggle('is-open');
      burger.classList.toggle('is-open', opened);
      burger.setAttribute('aria-expanded', String(opened));
    });
    // Закрываем меню после клика по пункту
    nav.addEventListener('click', function (e) {
      if (e.target.closest('.nav__link')) closeMenu();
    });
    // И по клавише Esc
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
  }

  /* ---------- 3. ПОЯВЛЕНИЕ БЛОКОВ ПРИ ПРОКРУТКЕ ---------- */
  // Любому элементу можно добавить class="reveal" — он будет всплывать.
  var revealItems = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry, i) {
        if (!entry.isIntersecting) return;
        // Небольшая задержка по очереди — эффект «каскада»
        setTimeout(function () { entry.target.classList.add('is-visible'); }, i * 60);
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealItems.forEach(function (el) { revealObserver.observe(el); });
  } else {
    // Старые браузеры: просто показываем всё
    revealItems.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- 4 и 5. АКТИВНЫЙ ПУНКТ МЕНЮ + ТЕНЬ ШАПКИ ---------- */
  var header = document.getElementById('header');
  var sections = document.querySelectorAll('main section[id]');
  var navLinks = document.querySelectorAll('.nav__link');
  var fab = document.getElementById('fab');
  var ticking = false;

  function onScroll() {
    // Тень/линия под шапкой после 20 px прокрутки
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 20);

    // Плавающая кнопка Telegram: показываем после первого экрана.
    // На десктопе она скрыта через CSS, поэтому проверка ширины не нужна.
    if (fab) fab.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.6);

    // Ищем секцию, которая сейчас в верхней трети экрана
    var current = '';
    sections.forEach(function (sec) {
      if (window.scrollY >= sec.offsetTop - 120) current = sec.id;
    });
    navLinks.forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('href') === '#' + current);
    });

    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(onScroll);
  }, { passive: true });

  onScroll();

  /* ---------- 6. ФОТО ---------- */
  // Если photo.jpg не найден — прячем картинку, остаются инициалы «ВВ».
  var heroPhoto = document.getElementById('heroPhoto');
  if (heroPhoto) {
    heroPhoto.addEventListener('error', function () { heroPhoto.style.display = 'none'; });
    if (heroPhoto.complete && heroPhoto.naturalWidth === 0) heroPhoto.style.display = 'none';
  }

  /* ---------- 7. ГОД В ПОДВАЛЕ ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- 8. КАРУСЕЛИ НА МОБИЛЬНОМ ----------
     Любой блок с классом .carousel на экранах уже 640 px превращается
     в горизонтальную ленту (это делает CSS). Здесь мы добавляем:
       - точки-индикаторы под лентой;
       - одноразовую подсказку «здесь можно листать»: лента чуть сдвигается
         вправо и возвращается, когда впервые попадает в экран.
     Автопрокрутки НЕТ сознательно: она мешает читать и требует кнопки паузы
     по требованиям доступности (WCAG 2.2.2). */
  var reduceMotion = window.matchMedia &&
                     window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  Array.prototype.forEach.call(document.querySelectorAll('.carousel'), function (track) {
    var items = Array.prototype.slice.call(track.children);
    if (items.length < 2) return;

    // Карусель «активна» только когда содержимое реально шире контейнера,
    // то есть когда сработал мобильный медиазапрос.
    function isActive() { return track.scrollWidth > track.clientWidth + 8; }

    // --- Точки-индикаторы ---
    var dots = document.createElement('div');
    dots.className = 'carousel-dots';
    dots.setAttribute('aria-hidden', 'true');
    items.forEach(function () { dots.appendChild(document.createElement('span')); });
    track.parentNode.insertBefore(dots, track.nextSibling);

    function updateDots() {
      if (!isActive()) return;
      // Активна та карточка, левый край которой ближе всего к позиции прокрутки
      var best = 0, bestDist = Infinity;
      items.forEach(function (item, i) {
        var dist = Math.abs(item.offsetLeft - track.scrollLeft - track.offsetLeft);
        if (dist < bestDist) { bestDist = dist; best = i; }
      });
      Array.prototype.forEach.call(dots.children, function (dot, i) {
        dot.classList.toggle('is-active', i === best);
      });
    }

    var dotsTicking = false;
    track.addEventListener('scroll', function () {
      if (dotsTicking) return;
      dotsTicking = true;
      window.requestAnimationFrame(function () { updateDots(); dotsTicking = false; });
    }, { passive: true });

    window.addEventListener('resize', updateDots);
    updateDots();

    // --- Одноразовая подсказка-подталкивание ---
    if (reduceMotion || !('IntersectionObserver' in window) || !track.scrollTo) return;

    var hinted = false;
    var hintObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting || hinted) return;
        hinted = true;
        hintObserver.disconnect();
        if (!isActive() || track.scrollLeft > 4) return; // пользователь уже листает сам
        track.scrollTo({ left: 28, behavior: 'smooth' });
        setTimeout(function () { track.scrollTo({ left: 0, behavior: 'smooth' }); }, 420);
      });
    }, { threshold: 0.5 });
    hintObserver.observe(track);
  });

})();
