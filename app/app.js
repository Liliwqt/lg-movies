(function () {
  'use strict';

  var PAGE_SIZE = 12;
  var PLAYER_ORIGIN = 'https://vidsrc.sh';
  var IMDB_ORIGIN = 'https://www.imdb.com';
  var POSTER_ORIGIN = 'https://images.metahub.space';
  var CHROMIUM = 'io.github.sarahahzub.chromium';
  var LG_BROWSER = 'com.webos.app.browser';
  var TRAILER_ORIGIN = 'https://www.critic.de/fileadmin/Trailer/';
  var TRAILERS = {
    tt0816692: '2013/12/Interstellar_Trailer-en.mp4',
    tt11378946: '2019/01/Michael_Trailer-2-en.mp4',
    tt12042730: '2019/01/Project_Hail_Mary_Trailer-en.mp4',
    tt26657236: '2019/01/Backrooms_Trailer-2-en.mp4',
    tt33071426: '2019/01/The_Drama_Trailer-en.mp4'
  };
  var IMDB_TRAILERS = {
    tt10160976: 'vi4064855577',
    tt15398776: 'vi652854553',
    tt1877830: 'vi3215114777'
  };
  var chromiumPreview = document.documentElement.hasAttribute('data-chromium-preview');
  var movies = window.IMDB_MOVIES || [];
  var byId = Object.create(null);
  var lists = { popular: movies };
  var headings = { popular: 'Popular movies', recent: 'Newest movies', rated: 'Top rated movies' };
  var sort = 'recent';
  var search = '';
  var page = 0;
  var lastMovieId = '';
  var lastCatalogScroll = 0;
  var activeView = 'catalog';
  var browserBridge = null;
  var ui = {};
  var ids = [
    'catalog', 'detail', 'search-form', 'query', 'results-heading', 'result-count',
    'results', 'empty', 'pagination', 'page-number', 'previous', 'next', 'back-catalog',
    'movie-title', 'movie-poster', 'movie-genres', 'movie-facts', 'play', 'trailer',
    'trailer-panel', 'trailer-video', 'trailer-toggle', 'trailer-close', 'trailer-status',
    'trailer-embed', 'lg-play', 'imdb-link'
  ];

  ids.forEach(function (id) { ui[id] = document.getElementById(id); });
  movies.forEach(function (movie) { byId[movie[0]] = movie; });

  function imdbId(value) {
    var input = value.trim();
    var match = /^(tt[0-9]{7,12})$/i.exec(input) ||
      /^(?:https?:\/\/)?(?:www\.|m\.)?imdb\.com\/title\/(tt[0-9]{7,12})(?:[/?#].*)?$/i.exec(input);
    return match ? match[1].toLowerCase() : '';
  }

  function imdbLink(id) {
    return IMDB_ORIGIN + '/title/' + id + '/';
  }

  function normalize(value) {
    var text = value.toLowerCase();
    if (text.normalize) text = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return text.replace(/[.,!?:;()&'"\-–—_/]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function movieList() {
    if (!lists[sort]) {
      if (sort === 'recent') {
        var year = new Date().getFullYear();
        lists.recent = movies.filter(function (movie) {
          return movie[2] >= year - 4 && movie[2] <= year;
        }).sort(function (first, second) { return second[2] - first[2] || second[6] - first[6]; });
      } else {
        lists.rated = movies.filter(function (movie) { return movie[6] >= 10000; })
          .sort(function (first, second) { return second[5] - first[5] || second[6] - first[6]; });
      }
    }
    if (!search) return lists[sort];

    var query = normalize(search);
    var words = query.split(' ');
    var matches = [];
    var exact = [];
    movies.forEach(function (movie) {
      var title = normalize(movie[1]);
      var original = normalize(movie[7]);
      if (title === query || original && original === query) {
        exact.push(movie);
      } else {
        var haystack = title + ' ' + original + ' ' + (movie[2] || '');
        if (words.every(function (word) { return haystack.indexOf(word) !== -1; })) matches.push(movie);
      }
    });
    return exact.concat(matches);
  }

  function focusElement(element) {
    if (element) element.focus();
  }

  function addPoster(slot, id, size) {
    var image = document.createElement('img');
    image.alt = '';
    image.setAttribute('decoding', 'async');
    image.setAttribute('referrerpolicy', 'no-referrer');
    image.hidden = true;
    image.addEventListener('load', function () { image.hidden = false; });
    slot.appendChild(image);
    image.src = POSTER_ORIGIN + '/poster/' + size + '/' + id + '/img';
  }

  function addMovie(fragment, movie) {
    var row = document.createElement('li');
    var button = document.createElement('button');
    var poster = document.createElement('span');
    var copy = document.createElement('span');
    var title = document.createElement('span');
    var meta = document.createElement('span');
    var labels = [];
    if (movie[2]) labels.push(movie[2]);
    if (movie[5] !== null) labels.push('IMDb ' + movie[5].toFixed(1));
    button.type = 'button';
    button.className = 'movie';
    button.id = 'movie-' + movie[0];
    button.title = movie[1];
    button.setAttribute('data-movie', movie[0]);
    poster.className = 'movie-poster';
    addPoster(poster, movie[0], 'small');
    copy.className = 'movie-copy';
    title.className = 'movie-title';
    title.textContent = movie[1];
    meta.className = 'movie-meta';
    meta.textContent = labels.join(' · ');
    copy.appendChild(title);
    if (labels.length) copy.appendChild(meta);
    button.appendChild(poster);
    button.appendChild(copy);
    row.appendChild(button);
    fragment.appendChild(row);
  }

  function renderCatalog() {
    var list = movieList();
    var pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    page = Math.max(0, Math.min(page, pages - 1));
    var fragment = document.createDocumentFragment();
    list.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).forEach(function (movie) { addMovie(fragment, movie); });
    ui.results.textContent = '';
    ui.results.appendChild(fragment);
    ui['results-heading'].textContent = search ? 'Search results' : headings[sort];
    ui['result-count'].textContent = list.length.toLocaleString() + (list.length === 1 ? ' movie' : ' movies');
    ui.empty.hidden = list.length !== 0;
    ui.pagination.hidden = pages <= 1;
    ui['page-number'].textContent = (page + 1) + ' / ' + pages;
    ui.previous.disabled = page === 0;
    ui.next.disabled = page + 1 >= pages;
    Array.prototype.forEach.call(document.querySelectorAll('[data-sort]'), function (button) {
      button.setAttribute('aria-pressed', String(!search && button.getAttribute('data-sort') === sort));
    });
  }

  function focusCatalog() {
    focusElement((lastMovieId && document.getElementById('movie-' + lastMovieId)) ||
      ui.results.querySelector('button') || ui.query);
  }

  function fact(list, name, value) {
    if (!value) return;
    var row = document.createElement('div');
    var label = document.createElement('dt');
    var detail = document.createElement('dd');
    row.className = 'fact';
    label.textContent = name;
    detail.textContent = value;
    row.appendChild(label);
    row.appendChild(detail);
    list.appendChild(row);
  }

  function renderDetail(id) {
    var movie = byId[id];
    var titleUrl = imdbLink(id);
    ui['movie-poster'].textContent = '';
    addPoster(ui['movie-poster'], id, 'medium');
    ui['movie-title'].textContent = movie ? movie[1] : id;
    ui['movie-genres'].textContent = movie ? movie[4].split(',').join(' · ') : '';
    ui['movie-facts'].textContent = '';
    if (movie) {
      fact(ui['movie-facts'], 'Year', movie[2]);
      fact(ui['movie-facts'], 'Runtime', movie[3] && movie[3] + ' min');
      fact(ui['movie-facts'], 'IMDb rating', movie[5] !== null && movie[5].toFixed(1) + ' / 10');
    }
    ui.play.href = PLAYER_ORIGIN + '/embed/movie/' + id;
    ui['lg-play'].href = ui.play.href;
    ui.trailer.hidden = !hasTrailer(id);
    ui['imdb-link'].href = titleUrl;
  }

  function hasTrailer(id) {
    return TRAILERS[id] || (chromiumPreview && IMDB_TRAILERS[id]);
  }

  function show(state) {
    var wasTrailer = !ui['trailer-panel'].hidden;
    if (wasTrailer) closeTrailer();
    var id = state && imdbId(state.id || '');
    activeView = id ? 'detail' : 'catalog';
    ui.catalog.hidden = Boolean(id);
    ui.detail.hidden = !id;
    if (id) {
      window.scrollTo(0, 0);
      renderDetail(id);
      if (state.trailer && hasTrailer(id)) openTrailer(id);
      else focusElement(wasTrailer && !ui.trailer.hidden ? ui.trailer : ui.play);
    } else {
      window.scrollTo(0, lastCatalogScroll);
      focusCatalog();
    }
  }

  function navigate(id) {
    if (activeView === 'catalog') lastCatalogScroll = window.pageYOffset;
    var state = { id: id };
    window.history.pushState(state, '', '#title/' + id);
    if (hasTrailer(id)) navigateToTrailer(id);
    else show(state);
  }

  function navigateToTrailer(id) {
    var state = { id: id, trailer: true };
    window.history.pushState(state, '', '#title/' + id + '/trailer');
    show(state);
  }

  function useExternalBrowser(event) {
    if (!ui['trailer-panel'].hidden) ui['trailer-video'].pause();
    if (typeof window.PalmServiceBridge !== 'function') return;
    event.preventDefault();
    var link = event.currentTarget;
    var browser = link === ui.play ? CHROMIUM : LG_BROWSER;
    launchBrowser(browser, link.href);
  }

  function closeTrailer() {
    var video = ui['trailer-video'];
    var embed = ui['trailer-embed'];
    ui['trailer-panel'].hidden = true;
    if (video.hasAttribute('src')) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    if (embed.hasAttribute('src')) embed.removeAttribute('src');
    ui['trailer-status'].textContent = '';
  }

  function playTrailerVideo() {
    var result = ui['trailer-video'].play();
    if (result && result.catch) {
      result.catch(function (error) {
        if (!ui['trailer-panel'].hidden && error.name !== 'AbortError') {
          ui['trailer-status'].textContent = error.name === 'NotAllowedError' ?
            'Press Play to start the trailer.' : 'The trailer is unavailable. Try again.';
        }
      });
    }
  }

  function openTrailer(id) {
    var direct = Boolean(TRAILERS[id]);
    var video = ui['trailer-video'];
    var embed = ui['trailer-embed'];
    video.hidden = !direct;
    embed.hidden = direct;
    ui['trailer-toggle'].hidden = !direct;
    ui['trailer-panel'].hidden = false;
    ui['trailer-toggle'].textContent = 'Play';
    ui['trailer-status'].textContent = 'Loading trailer…';
    if (direct) video.src = TRAILER_ORIGIN + TRAILERS[id];
    else embed.src = IMDB_ORIGIN + '/video/embed/' + IMDB_TRAILERS[id] + '/?autoplay=true';
    ui['trailer-panel'].scrollIntoView(true);
    focusElement(direct ? ui['trailer-toggle'] : ui['trailer-close']);
    if (direct) playTrailerVideo();
  }

  function toggleTrailer() {
    if (ui['trailer-video'].paused) playTrailerVideo();
    else ui['trailer-video'].pause();
  }

  function launchBrowser(browser, url) {
    var params = { target: url };
    if (browser === CHROMIUM) params.fullscreen = true;
    var bridge = new window.PalmServiceBridge();
    browserBridge = bridge;
    bridge.onservicecallback = function (result) {
      if (browserBridge !== bridge) return;
      browserBridge = null;
      var reply;
      try { reply = JSON.parse(result); } catch (error) { reply = null; }
      if (reply && reply.returnValue) return;
      if (browser === CHROMIUM) launchBrowser(LG_BROWSER, url);
      else window.open(url, '_blank', 'noopener');
    };
    bridge.call('luna://com.webos.applicationManager/launch', JSON.stringify({
      id: browser, params: params
    }));
  }

  function moveFocus(horizontal, direction) {
    var current = document.activeElement;
    if (!current || current === document.body) {
      if (activeView === 'catalog') focusCatalog();
      return;
    }
    var rect = current.getBoundingClientRect();
    var x = rect.left + rect.width / 2;
    var y = rect.top + rect.height / 2;
    var area = ui['trailer-panel'].hidden ? ui[activeView] : ui['trailer-panel'];
    var candidates = area.querySelectorAll('button:not([disabled]), input, a[href], iframe:not([hidden])');
    var best = null;
    var cost = Infinity;
    Array.prototype.forEach.call(candidates, function (candidate) {
      if (candidate === current || !candidate.getClientRects().length) return;
      var next = candidate.getBoundingClientRect();
      var dx = next.left + next.width / 2 - x;
      var dy = next.top + next.height / 2 - y;
      var forward = direction * (horizontal ? dx : dy);
      var lateral = Math.abs(horizontal ? dy : dx);
      if (forward <= 4) return;
      var score = forward + lateral * (horizontal ? 5 : 2.5);
      if (score < cost) {
        best = candidate;
        cost = score;
      }
    });
    focusElement(best);
  }

  ui['search-form'].addEventListener('submit', function (event) {
    event.preventDefault();
    var value = ui.query.value.trim();
    var id = imdbId(value);
    if (id) {
      lastMovieId = id;
      navigate(id);
      return;
    }
    search = value;
    page = 0;
    lastMovieId = '';
    renderCatalog();
    focusCatalog();
  });
  ui.results.addEventListener('click', function (event) {
    var button = event.target.closest('[data-movie]');
    if (!button) return;
    lastMovieId = button.getAttribute('data-movie');
    navigate(lastMovieId);
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-sort]'), function (button) {
    button.addEventListener('click', function () {
      sort = button.getAttribute('data-sort');
      search = '';
      ui.query.value = '';
      page = 0;
      lastMovieId = '';
      renderCatalog();
    });
  });
  ui.previous.addEventListener('click', function () { page -= 1; renderCatalog(); focusCatalogOnPage(); });
  ui.next.addEventListener('click', function () { page += 1; renderCatalog(); focusCatalogOnPage(); });
  function focusCatalogOnPage() {
    lastMovieId = '';
    focusCatalog();
  }
  ui['back-catalog'].addEventListener('click', function () { window.history.back(); });
  ui.trailer.addEventListener('click', function () {
    var id = window.history.state && window.history.state.id;
    if (!hasTrailer(id) || !ui['trailer-panel'].hidden) return;
    navigateToTrailer(id);
  });
  ui['trailer-toggle'].addEventListener('click', toggleTrailer);
  ui['trailer-close'].addEventListener('click', function () { window.history.back(); });
  ui['trailer-embed'].addEventListener('load', function () {
    if (!ui['trailer-panel'].hidden && !ui['trailer-embed'].hidden) ui['trailer-status'].textContent = '';
  });
  ui['trailer-video'].addEventListener('playing', function () {
    if (ui['trailer-panel'].hidden) return;
    ui['trailer-toggle'].textContent = 'Pause';
    ui['trailer-status'].textContent = '';
  });
  ['pause', 'ended', 'error'].forEach(function (name) {
    ui['trailer-video'].addEventListener(name, function () {
      if (ui['trailer-panel'].hidden) return;
      ui['trailer-toggle'].textContent = 'Play';
      ui['trailer-status'].textContent = name === 'error' ? 'The trailer is unavailable. Try again.' : '';
    });
  });
  if (chromiumPreview || document.documentElement.hasAttribute('data-player-preview')) {
    ui.play.removeAttribute('target');
    if (!chromiumPreview) ui.play.textContent = 'Play in Movies';
    ui['lg-play'].hidden = true;
  } else {
    ui.play.addEventListener('click', useExternalBrowser);
    ui['lg-play'].addEventListener('click', useExternalBrowser);
    ui['imdb-link'].addEventListener('click', useExternalBrowser);
  }
  window.addEventListener('popstate', function (event) { show(event.state); });
  document.addEventListener('keydown', function (event) {
    var key = event.keyCode;
    if (!ui['trailer-panel'].hidden && !ui['trailer-video'].hidden) {
      if (key === 415 || event.key === 'MediaPlay') {
        event.preventDefault();
        playTrailerVideo();
        return;
      }
      if (key === 19 || event.key === 'MediaPause') {
        event.preventDefault();
        ui['trailer-video'].pause();
        return;
      }
      if (key === 179 || event.key === 'MediaPlayPause') {
        event.preventDefault();
        toggleTrailer();
        return;
      }
    }
    if ((key === 27 || key === 461) && activeView !== 'catalog') {
      event.preventDefault();
      window.history.back();
      return;
    }
    if (key < 37 || key > 40) return;
    if (event.target.tagName === 'INPUT' && (key === 37 || key === 39)) return;
    event.preventDefault();
    moveFocus(key === 37 || key === 39, key === 37 || key === 38 ? -1 : 1);
  });
  var initial = /^#title\/(tt[0-9]{7,12})(?:\/(?:play|video|trailer))?$/.exec(window.location.hash);
  renderCatalog();
  if (initial && !window.history.state) {
    window.history.replaceState(null, '', '#catalog');
    navigate(initial[1]);
  } else {
    show(window.history.state);
  }
}());
