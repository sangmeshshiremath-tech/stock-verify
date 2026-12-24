/* Stock Verify: the whole app is index.html. It is kept on the phone and opens without internet, also on a very weak signal */
var V='stockverify-v145';
var SHELL=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
function put(u,res){return caches.open(V).then(function(c){return c.put(u,res)}).catch(function(){})}
self.addEventListener('install',function(e){
  /* index.html must be saved, or the old copy stays; the icons are optional */
  e.waitUntil(caches.open(V).then(function(c){return Promise.all(SHELL.map(function(u){return fetch(new Request(u,{cache:'reload'})).then(function(res){if(!res.ok)throw new Error(u);return c.put(u,res)}).catch(function(x){if(u==='index.html')throw x})}))}).then(function(){return self.skipWaiting()}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==V}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));
});
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET')return;
  var u=new URL(r.url);if(u.origin!==self.location.origin)return;
  if(/[?&]c=/.test(u.search))return; /* "is there a new version" always asks the internet */
  var page=r.mode==='navigate'||/\/(index\.html)?$/.test(u.pathname),key=page?'index.html':r;
  var hit=caches.open(V).then(function(c){return c.match(key,{ignoreSearch:true})});
  var net=fetch(r,{cache:'no-cache'}).then(function(res){
    if(!res||!res.ok)throw new Error('bad');
    if(!page)return put(key,res.clone()).then(function(){return res});
    /* a sign-in page of a Wi-Fi hotspot must never replace the app */
    return res.clone().text().then(function(t){if(/var APPV=\d+/.test(t))return put(key,res.clone()).then(function(){return res});return hit.then(function(h){return h||res})});
  });
  e.waitUntil(net.catch(function(){}));
  e.respondWith(hit.then(function(h){
    if(!h)return net;
    return new Promise(function(ok){var t=setTimeout(function(){ok(h)},2500);net.then(function(x){clearTimeout(t);ok(x)},function(){clearTimeout(t);ok(h)})});
  }));
});
