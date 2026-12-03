'use strict';

var fs = require('fs');
var http = require('http');
var Service = require('webos-service');
var service = new Service('com.local.lgmovies.chromium.catalog');

// Chromium starts separately and may need several seconds to request the page.
service.activityManager.idleTimeout = 45;

service.register('start', function (message) {
  fs.readFile(__dirname + '/movies.html', function (error, page) {
    if (error) {
      message.respond({ returnValue: false, errorText: 'Catalog missing' });
      return;
    }

    var server = http.createServer(function (request, response) {
      if (request.method !== 'GET' || request.url !== '/' ||
          request.headers.host !== '127.0.0.1:' + server.address().port) {
        response.writeHead(404);
        response.end();
        return;
      }
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': page.length,
        'Content-Security-Policy': "frame-ancestors 'none'",
        'X-Content-Type-Options': 'nosniff'
      });
      response.end(page);
    });
    server.once('error', function () {
      message.respond({ returnValue: false, errorText: 'Catalog server unavailable' });
    });
    server.listen(0, '127.0.0.1', function () {
      message.respond({ returnValue: true, url: 'http://127.0.0.1:' + server.address().port + '/' });
    });
  });
});
