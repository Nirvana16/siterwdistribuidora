/* Menezes Distribuidora - efeitos da página (JavaScript puro, sem bibliotecas).
   A rolagem nunca é interceptada: os efeitos apenas leem a posição da página.
   Desktop e celular compartilham os mesmos momentos; o que muda é a medida de cada um.
   Com "movimento reduzido" ativo no sistema, a composição aparece pronta. */
(function () {
  'use strict';
  var raiz = document.documentElement;
  var calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var largo = window.matchMedia('(min-width: 961px)');
  var semCursor = window.matchMedia('(hover: none)').matches;
  var temVigia = 'IntersectionObserver' in window;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var limitar = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var aoMudarLargura = function (f) { if (largo.addEventListener) largo.addEventListener('change', f); else largo.addListener(f); };
  var suave = function () { return calmo ? 'auto' : 'smooth'; };

  /* Libera as animações de abertura no quadro seguinte ao carregamento. */
  requestAnimationFrame(function () { requestAnimationFrame(function () { raiz.classList.add('pronto'); }); });

  /* ---------- Frase que acende palavra a palavra ---------- */
  var acendem = $$('[data-acende]').map(function (el) {
    var texto = el.textContent.trim();
    el.setAttribute('aria-label', texto); el.textContent = '';
    var palavras = texto.split(/\s+/).map(function (p) {
      var s = document.createElement('span');
      s.className = 'luz'; s.setAttribute('aria-hidden', 'true'); s.textContent = p;
      el.appendChild(s); el.appendChild(document.createTextNode(' '));
      return s;
    });
    return { el: el, palavras: palavras, ate: -1 };
  });

  /* ---------- Menu no celular ---------- */
  var botaoMenu = $('.abre-menu'), menu = $('#menu');
  if (botaoMenu && menu) {
    var definirMenu = function (aberto) {
      menu.classList.toggle('aberto', aberto); raiz.classList.toggle('menu-aberto', aberto);
      botaoMenu.setAttribute('aria-expanded', aberto ? 'true' : 'false');
      botaoMenu.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    };
    botaoMenu.addEventListener('click', function () { definirMenu(!menu.classList.contains('aberto')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) definirMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') definirMenu(false); });
    aoMudarLargura(function () { definirMenu(false); });
  }

  /* ---------- A seção visível fica marcada no menu ---------- */
  var trilho = $('.trilho');
  var links = menu ? $$('a[href^="#"]', menu).filter(function (a) { return !a.classList.contains('botao'); }) : [];
  var linkAtual = null;
  function marcar(link) {
    linkAtual = link;
    links.forEach(function (a) { a.classList.toggle('atual', a === link); });
    if (!trilho) return;
    if (!link) { trilho.style.opacity = 0; return; }
    trilho.style.opacity = 1;
    trilho.style.width = link.offsetWidth + 'px';
    trilho.style.transform = 'translateX(' + link.offsetLeft + 'px)';
  }
  if (links.length && temVigia) {
    var espia = new IntersectionObserver(function (itens) {
      itens.forEach(function (i) {
        var link = links.filter(function (a) { return a.getAttribute('href') === '#' + i.target.id; })[0];
        if (i.isIntersecting) marcar(link);
        else if (linkAtual === link) marcar(null);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (a) { var alvo = $(a.getAttribute('href')); if (alvo) espia.observe(alvo); });
    window.addEventListener('resize', function () { marcar(linkAtual); });
  }

  /* ---------- Dígitos rolantes: uma única rolagem curta até o valor final ---------- */
  function prepararRolo(el) {
    var texto = el.textContent.trim(), k = 0;
    el.setAttribute('aria-label', texto); el.classList.add('rola'); el.textContent = '';
    texto.split('').forEach(function (c) {
      if (!/\d/.test(c)) { var fixo = document.createElement('span'); fixo.textContent = c; fixo.setAttribute('aria-hidden', 'true'); el.appendChild(fixo); return; }
      var col = document.createElement('span'), fita = document.createElement('span');
      col.className = 'rola-col'; col.setAttribute('aria-hidden', 'true');
      fita.className = 'rola-fita'; fita.style.setProperty('--k', k++); fita.dataset.alvo = c;
      for (var d = 0; d <= 9; d++) { var s = document.createElement('span'); s.textContent = d; fita.appendChild(s); }
      col.appendChild(fita); el.appendChild(col);
    });
  }
  function rolar(el) { $$('.rola-fita', el).forEach(function (f) { f.style.transform = 'translateY(-' + (f.dataset.alvo * 10) + '%)'; }); }
  if (!calmo) $$('[data-rola]').forEach(prepararRolo);

  /* ---------- Entradas na tela ---------- */
  var entram = $$('[data-entra]');
  function chegou(el) {
    el.classList.add('visivel');
    $$('[data-rola]', el).forEach(rolar);
    if (el.getAttribute('data-entra') === 'figura') setTimeout(function () { el.classList.add('assentada'); }, 1500);
  }
  if (temVigia) {
    var vigia = new IntersectionObserver(function (itens) {
      itens.forEach(function (i) { if (i.isIntersecting) { chegou(i.target); vigia.unobserve(i.target); } });
    }, { rootMargin: '0px 0px -14% 0px', threshold: 0.15 });
    entram.forEach(function (el) { vigia.observe(el); });
  } else {
    entram.forEach(chegou);
  }

  /* ---------- Faixa em movimento: pausa fora da tela e enquanto o dedo estiver sobre ela ---------- */
  $$('.faixa-frase').forEach(function (faixa) {
    if (temVigia) new IntersectionObserver(function (e) { faixa.classList.toggle('fora', !e[0].isIntersecting); }).observe(faixa);
    faixa.addEventListener('touchstart', function () { faixa.classList.add('segura'); }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (ev) { faixa.addEventListener(ev, function () { faixa.classList.remove('segura'); }, { passive: true }); });
  });

  /* ---------- Missão, visão e valores: o plano acompanha o texto que está sendo lido ---------- */
  var principios = $$('[data-principios]').map(function (bloco) {
    var figura = $('.principios-figura', bloco), faces = $$('.face', bloco), textos = $$('article', bloco), preso = -1, ativo = -1;
    function ativar(n) {
      if (n === ativo) return; ativo = n;
      faces.forEach(function (f) { f.classList.toggle('ativa', +f.dataset.face === n); });
      textos.forEach(function (t) { t.classList.toggle('ativa', +t.dataset.face === n); });
    }
    faces.forEach(function (f) {
      var n = +f.dataset.face;
      /* Tocar num plano leva ao texto dele: no celular, para logo abaixo da pirâmide fixa. */
      function ir() {
        if (largo.matches) { textos[n].scrollIntoView({ block: 'center', behavior: suave() }); return; }
        var topoFixo = parseFloat(getComputedStyle(figura).top) || 0;
        var alvo = textos[n].getBoundingClientRect().top + window.scrollY - topoFixo - figura.offsetHeight - 4;
        window.scrollTo({ top: alvo, behavior: suave() });
      }
      f.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { preso = n; ativar(n); } });
      f.addEventListener('pointerleave', function () { preso = -1; });
      f.addEventListener('click', ir);
      f.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ir(); } });
    });
    return { textos: textos, figura: figura, ativar: ativar, preso: function () { return preso; } };
  });

  /* ---------- Estrutura: cada etapa troca a foto da janela por um corte diagonal;
     com a página parada, as fotos da etapa se alternam sozinhas; no celular também dá para deslizar ---------- */
  $$('[data-travessia]').forEach(function (bloco) {
    var janela = $('.travessia-janela', bloco), marcas = $('.janela-marcas', bloco), etapas = $$('.travessia-etapas li', bloco);
    var grupos = etapas.map(function (e, i) { return { fotos: $$('img[data-etapa="' + i + '"]', janela), k: 0, manual: false }; });
    var atual = 0, naTela = false, espera = null, relogio = null, passo = null;
    function exibir(foto) {
      var velha = $('img.ativa', janela);
      if (velha === foto) return;
      $$('img.saindo', janela).forEach(function (f) { f.classList.remove('saindo'); });
      if (velha) { velha.classList.remove('ativa'); velha.classList.add('saindo'); }
      foto.classList.add('ativa');
    }
    function pintar() {
      var g = grupos[atual];
      exibir(g.fotos[g.k]);
      marcas.textContent = '';
      if (g.fotos.length > 1) g.fotos.forEach(function (f, n) { var m = document.createElement('i'); if (n === g.k) m.className = 'ativa'; marcas.appendChild(m); });
    }
    function girar(sentido) {
      var g = grupos[atual], n = g.fotos.length;
      if (n < 2) return;
      g.k = (g.k + (sentido === -1 ? -1 : 1) + n) % n; pintar();
    }
    /* Só gira depois que a rolagem para por um instante, com a seção na tela e sem troca manual na etapa. */
    function aguardar() {
      clearTimeout(espera); clearInterval(relogio);
      if (calmo || !naTela || grupos[atual].manual) return;
      espera = setTimeout(function () { relogio = setInterval(girar, 4000); }, 1200);
    }
    function mostrar(n) {
      etapas.forEach(function (e, i) { e.classList.toggle('ativa', i === n); });
      atual = n; pintar(); aguardar();
    }
    pintar();
    if (!temVigia) return;
    /* No celular a leitura acontece abaixo da janela fixa, por isso a linha de troca fica mais embaixo. */
    function vigiarEtapas() {
      if (passo) passo.disconnect();
      passo = new IntersectionObserver(function (itens) {
        itens.forEach(function (i) { if (i.isIntersecting) mostrar(etapas.indexOf(i.target)); });
      }, { rootMargin: largo.matches ? '-46% 0px -46% 0px' : '-60% 0px -36% 0px' });
      etapas.forEach(function (e) { passo.observe(e); });
    }
    vigiarEtapas(); aoMudarLargura(vigiarEtapas);
    new IntersectionObserver(function (e) { naTela = e[0].isIntersecting; aguardar(); }, { threshold: 0.1 }).observe(bloco);
    window.addEventListener('scroll', aguardar, { passive: true });
    var toque = null;
    janela.addEventListener('touchstart', function (e) { toque = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
    janela.addEventListener('touchend', function (e) {
      if (!toque) return;
      var dx = e.changedTouches[0].clientX - toque.x, dy = e.changedTouches[0].clientY - toque.y; toque = null;
      if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      grupos[atual].manual = true; girar(dx < 0 ? 1 : -1); aguardar();
    }, { passive: true });
  });

  /* ---------- Marcas: fileiras em sentidos alternados conforme a rolagem
     (quatro fileiras centralizadas no desktop; cinco de ponta a ponta no celular) ---------- */
  var fileiras = [];
  function montarFileiras() {
    $$('[data-fileiras]').forEach(function (bloco) {
      var itens = $$('li', bloco); if (!itens.length) return;
      var antigas = $$('.marcas', bloco);
      var rotulo = bloco.getAttribute('data-rotulo') || antigas[0].getAttribute('aria-label') || 'Marcas parceiras';
      bloco.setAttribute('data-rotulo', rotulo);
      var cortes = largo.matches ? [7, 6, 7, 6] : [6, 5, 5, 5, 5], i = 0;
      var novas = cortes.map(function (qtd, n) {
        var ul = document.createElement('ul');
        ul.className = 'marcas fileira'; ul.dataset.sentido = n % 2 ? '-1' : '1';
        if (n === 0) ul.setAttribute('aria-label', rotulo);
        itens.slice(i, i + qtd).forEach(function (li) { ul.appendChild(li); });
        i += qtd; return ul;
      });
      antigas.forEach(function (u) { u.remove(); });
      novas.forEach(function (u) { bloco.appendChild(u); });
    });
    fileiras = $$('.fileira').map(function (el) { return { el: el, sentido: +el.dataset.sentido }; });
  }
  if (!calmo) { montarFileiras(); aoMudarLargura(function () { montarFileiras(); agendar(); }); }

  /* ---------- Mapa: as regiões aparecem a partir da sede e respondem ao cursor, ao toque e ao teclado.
     No celular, uma barra de regiões acompanha o mapa e mostra só os municípios da região escolhida. ---------- */
  $$('[data-mapa]').forEach(function (bloco) {
    var mapa = $('.mapa', bloco), area = $('.mapa-area', bloco), recortes = $$('.mapa-recorte', bloco);
    var lista = $('.regioes', bloco), itens = $$('li', lista), legenda = $('figcaption', mapa);
    var grade = window.MAPA_GRADE, presa = 0, botoes = [];

    var barra = document.createElement('div'), dica = document.createElement('p');
    barra.className = 'regioes-barra'; barra.setAttribute('role', 'group'); barra.setAttribute('aria-label', 'Regiões atendidas');
    dica.className = 'regioes-dica'; dica.textContent = 'Toque em uma região do mapa ou escolha uma acima.';
    itens.forEach(function (li) {
      var b = document.createElement('button'), cor = document.createElement('i');
      b.type = 'button'; b.dataset.regiao = li.dataset.regiao; b.style.setProperty('--c', li.style.getPropertyValue('--c'));
      b.appendChild(cor); b.appendChild(document.createTextNode($('h3', li).childNodes[1].textContent.trim()));
      b.addEventListener('click', function () { prender(+b.dataset.regiao); });
      barra.appendChild(b); botoes.push(b);
    });
    lista.parentNode.insertBefore(barra, lista); lista.parentNode.insertBefore(dica, lista.nextSibling);
    bloco.classList.add('com-barra');
    if (semCursor && legenda) legenda.textContent = 'Toque em uma região para ver os municípios atendidos.';

    function destacar(n) {
      mapa.classList.toggle('destaque', n > 0); mapa.classList.toggle('norte', n === 1);
      bloco.classList.toggle('tem-ativa', n > 0);
      recortes.forEach(function (r) { r.classList.toggle('ativa', +r.dataset.regiao === n); });
      itens.forEach(function (li) { li.classList.toggle('ativa', +li.dataset.regiao === n); });
      botoes.forEach(function (b) {
        var ativa = +b.dataset.regiao === n;
        b.classList.toggle('ativa', ativa); b.setAttribute('aria-pressed', ativa ? 'true' : 'false');
        if (ativa && barra.scrollWidth > barra.clientWidth) barra.scrollTo({ left: b.offsetLeft - (barra.clientWidth - b.offsetWidth) / 2, behavior: suave() });
      });
    }
    function prender(n) { presa = presa === n ? 0 : n; destacar(presa); }
    /* Região sob o ponto tocado; se cair numa divisa ou no mar, vale a região mais próxima. */
    function regiaoEm(e) {
      if (!grade) return 0;
      var r = area.getBoundingClientRect();
      var c = Math.floor((e.clientX - r.left) / r.width * grade.colunas), l = Math.floor((e.clientY - r.top) / r.height * grade.linhas);
      var ler = function (x, y) { return x < 0 || y < 0 || x >= grade.colunas || y >= grade.linhas ? 0 : +grade.dados.charAt(y * grade.colunas + x); };
      var achou = ler(c, l);
      for (var raio = 1; !achou && raio <= 2; raio++)
        for (var dy = -raio; dy <= raio && !achou; dy++)
          for (var dx = -raio; dx <= raio && !achou; dx++) achou = ler(c + dx, l + dy);
      return achou;
    }
    function entrar() {
      mapa.classList.add('entrou');
      setTimeout(function () {
        mapa.classList.add('pronta');
        /* No celular a primeira região já chega escolhida, para mostrar que o mapa responde ao toque. */
        if (!largo.matches && !presa) prender(1);
      }, calmo ? 0 : 2100);
    }
    if (temVigia && !calmo) {
      var olho = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { entrar(); olho.disconnect(); } }, { threshold: 0.35 });
      olho.observe(area);
    } else entrar();
    itens.forEach(function (li) {
      var n = +li.dataset.regiao;
      li.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') destacar(n); });
      li.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') destacar(presa); });
      li.addEventListener('focus', function () { destacar(n); });
      li.addEventListener('blur', function () { destacar(presa); });
      li.addEventListener('click', function () { if (largo.matches) prender(n); });
      li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); prender(n); } });
    });
    area.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var n = regiaoEm(e); area.style.cursor = n ? 'pointer' : ''; destacar(n || presa);
    });
    area.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') destacar(presa); });
    area.addEventListener('click', function (e) { var n = regiaoEm(e); if (n) prender(n); else if (presa) prender(presa); });
  });

  /* ---------- Atalho de WhatsApp: some quando os canais de contato já estão na tela
     e, no celular, durante as partes interativas, para não cobrir o conteúdo ---------- */
  var zap = $('.zap'), contatoVisivel = false, interativas = 0;
  if (zap && temVigia) {
    if ($('#contato')) new IntersectionObserver(function (e) { contatoVisivel = e[0].isIntersecting; agendar(); }, { threshold: 0.2 }).observe($('#contato'));
    var cerca = new IntersectionObserver(function (itens) {
      itens.forEach(function (i) { interativas += i.isIntersecting ? 1 : -1; });
      interativas = Math.max(0, interativas); agendar();
    }, { rootMargin: '-38% 0px -38% 0px' });
    $$('.principios-grade, .travessia, .fileiras, .territorio-grade').forEach(function (el) { cerca.observe(el); });
  }

  /* ---------- Tudo o que acompanha a rolagem, num único quadro de animação ---------- */
  var topo = $('.topo'), abertura = $('.abertura'), pecas = $('.empresa-pecas');
  var camadas = $$('.camada').map(function (g) { return { g: g, f: parseFloat(g.dataset.profundidade) || 0 }; });
  var deslizam = $$('[data-desliza]');
  var agendado = false;

  function quadro() {
    agendado = false;
    var y = window.scrollY, alt = window.innerHeight, desktop = largo.matches;
    if (topo) topo.classList.toggle('compacto', y > 80);
    if (zap) zap.classList.toggle('visivel', y > alt * 0.6 && !contatoVisivel && (desktop || !interativas));

    if (!calmo) {
      if (abertura && y < alt * 1.2) {
        abertura.style.setProperty('--y', Math.round(Math.min(y, desktop ? 700 : 440)));
        if (desktop) camadas.forEach(function (c) { c.g.style.transform = 'translate3d(0,' + (-y * c.f).toFixed(1) + 'px,0)'; });
      }
      if (desktop) deslizam.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > alt) return;
        el.style.setProperty('--desl', (((r.top + r.height / 2) / alt - 0.5) * 60).toFixed(1) + 'px');
      });
      fileiras.forEach(function (f) {
        var r = f.el.getBoundingClientRect();
        if (r.bottom < -80 || r.top > alt + 80) return;
        var p = limitar((alt - r.top) / (alt + r.height), 0, 1), x;
        if (desktop) x = (0.5 - p) * 140 * f.sentido;
        else x = -(f.sentido > 0 ? p : 1 - p) * Math.max(0, f.el.offsetWidth - window.innerWidth);
        f.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
      });
    }

    /* Peças da seção Empresa (celular): chegam dispersas e se juntam conforme a leitura termina. */
    if (pecas && !desktop) {
      var rp = pecas.getBoundingClientRect();
      if (rp.top < alt + 40 && rp.bottom > -40) pecas.style.setProperty('--t', calmo ? 1 : limitar((alt * 0.98 - rp.top) / 250, 0, 1).toFixed(3));
    }

    acendem.forEach(function (a) {
      var r = a.el.getBoundingClientRect();
      var p = calmo ? 1 : limitar((alt * 0.8 - r.top) / (r.height + alt * 0.28), 0, 1);
      var ate = Math.ceil(p * a.palavras.length);
      if (ate === a.ate) return;
      a.ate = ate;
      a.palavras.forEach(function (s, n) { s.classList.toggle('acesa', n < ate); });
    });

    principios.forEach(function (pr) {
      if (pr.preso() >= 0) return;
      var linha = alt * (desktop ? 0.5 : 0.62), melhor = 0, menor = Infinity;
      pr.textos.forEach(function (t, n) {
        var r = t.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - linha);
        if (d < menor) { menor = d; melhor = n; }
      });
      pr.ativar(melhor);
    });
  }
  function agendar() { if (!agendado) { agendado = true; requestAnimationFrame(quadro); } }
  window.addEventListener('scroll', agendar, { passive: true });
  window.addEventListener('resize', agendar);
  quadro();
})();
