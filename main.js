// Markdown Note Relay: build with node scripts/build.cjs.
const Zip = (() => { const module = {exports: {}}; const exports = module.exports;
// JSZip 3.10.1 with timer fallbacks retained and script injection fallbacks removed.
// See THIRD_PARTY_LICENSES.md. Same dependency build used in Vault Relay Mix 8.7.5.
const setImmediate=typeof globalThis.setImmediate==='function'?globalThis.setImmediate.bind(globalThis):(fn,...args)=>setTimeout(()=>fn(...args),0);
/*!

JSZip v3.10.1 - A JavaScript class for generating and reading zip files
<http://stuartk.com/jszip>

(c) 2009-2016 Stuart Knightley <stuart [at] stuartk.com>
Dual licenced under the MIT license or GPLv3. See https://raw.github.com/Stuk/jszip/main/LICENSE.markdown.

JSZip uses the library pako released under the MIT license :
https://github.com/nodeca/pako/blob/main/LICENSE
*/

!function(e){if("object"==typeof exports&&"undefined"!=typeof module)module.exports=e();else if("function"==typeof define&&define.amd)define([],e);else{("undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:this).JSZip=e()}}(function(){return function s(a,o,h){function u(r,e){if(!o[r]){if(!a[r]){var t="function"==typeof require&&require;if(!e&&t)return t(r,!0);if(l)return l(r,!0);var n=new Error("Cannot find module '"+r+"'");throw n.code="MODULE_NOT_FOUND",n}var i=o[r]={exports:{}};a[r][0].call(i.exports,function(e){var t=a[r][1][e];return u(t||e)},i,i.exports,s,a,o,h)}return o[r].exports}for(var l="function"==typeof require&&require,e=0;e<h.length;e++)u(h[e]);return u}({1:[function(e,t,r){"use strict";var d=e("./utils"),c=e("./support"),p="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";r.encode=function(e){for(var t,r,n,i,s,a,o,h=[],u=0,l=e.length,f=l,c="string"!==d.getTypeOf(e);u<e.length;)f=l-u,n=c?(t=e[u++],r=u<l?e[u++]:0,u<l?e[u++]:0):(t=e.charCodeAt(u++),r=u<l?e.charCodeAt(u++):0,u<l?e.charCodeAt(u++):0),i=t>>2,s=(3&t)<<4|r>>4,a=1<f?(15&r)<<2|n>>6:64,o=2<f?63&n:64,h.push(p.charAt(i)+p.charAt(s)+p.charAt(a)+p.charAt(o));return h.join("")},r.decode=function(e){var t,r,n,i,s,a,o=0,h=0,u="data:";if(e.substr(0,u.length)===u)throw new Error("Invalid base64 input, it looks like a data url.");var l,f=3*(e=e.replace(/[^A-Za-z0-9+/=]/g,"")).length/4;if(e.charAt(e.length-1)===p.charAt(64)&&f--,e.charAt(e.length-2)===p.charAt(64)&&f--,f%1!=0)throw new Error("Invalid base64 input, bad content length.");for(l=c.uint8array?new Uint8Array(0|f):new Array(0|f);o<e.length;)t=p.indexOf(e.charAt(o++))<<2|(i=p.indexOf(e.charAt(o++)))>>4,r=(15&i)<<4|(s=p.indexOf(e.charAt(o++)))>>2,n=(3&s)<<6|(a=p.indexOf(e.charAt(o++))),l[h++]=t,64!==s&&(l[h++]=r),64!==a&&(l[h++]=n);return l}},{"./support":30,"./utils":32}],2:[function(e,t,r){"use strict";var n=e("./external"),i=e("./stream/DataWorker"),s=e("./stream/Crc32Probe"),a=e("./stream/DataLengthProbe");function o(e,t,r,n,i){this.compressedSize=e,this.uncompressedSize=t,this.crc32=r,this.compression=n,this.compressedContent=i}o.prototype={getContentWorker:function(){var e=new i(n.Promise.resolve(this.compressedContent)).pipe(this.compression.uncompressWorker()).pipe(new a("data_length")),t=this;return e.on("end",function(){if(this.streamInfo.data_length!==t.uncompressedSize)throw new Error("Bug : uncompressed data size mismatch")}),e},getCompressedWorker:function(){return new i(n.Promise.resolve(this.compressedContent)).withStreamInfo("compressedSize",this.compressedSize).withStreamInfo("uncompressedSize",this.uncompressedSize).withStreamInfo("crc32",this.crc32).withStreamInfo("compression",this.compression)}},o.createWorkerFrom=function(e,t,r){return e.pipe(new s).pipe(new a("uncompressedSize")).pipe(t.compressWorker(r)).pipe(new a("compressedSize")).withStreamInfo("compression",t)},t.exports=o},{"./external":6,"./stream/Crc32Probe":25,"./stream/DataLengthProbe":26,"./stream/DataWorker":27}],3:[function(e,t,r){"use strict";var n=e("./stream/GenericWorker");r.STORE={magic:"\0\0",compressWorker:function(){return new n("STORE compression")},uncompressWorker:function(){return new n("STORE decompression")}},r.DEFLATE=e("./flate")},{"./flate":7,"./stream/GenericWorker":28}],4:[function(e,t,r){"use strict";var n=e("./utils");var o=function(){for(var e,t=[],r=0;r<256;r++){e=r;for(var n=0;n<8;n++)e=1&e?3988292384^e>>>1:e>>>1;t[r]=e}return t}();t.exports=function(e,t){return void 0!==e&&e.length?"string"!==n.getTypeOf(e)?function(e,t,r,n){var i=o,s=n+r;e^=-1;for(var a=n;a<s;a++)e=e>>>8^i[255&(e^t[a])];return-1^e}(0|t,e,e.length,0):function(e,t,r,n){var i=o,s=n+r;e^=-1;for(var a=n;a<s;a++)e=e>>>8^i[255&(e^t.charCodeAt(a))];return-1^e}(0|t,e,e.length,0):0}},{"./utils":32}],5:[function(e,t,r){"use strict";r.base64=!1,r.binary=!1,r.dir=!1,r.createFolders=!0,r.date=null,r.compression=null,r.compressionOptions=null,r.comment=null,r.unixPermissions=null,r.dosPermissions=null},{}],6:[function(e,t,r){"use strict";var n=null;n="undefined"!=typeof Promise?Promise:e("lie"),t.exports={Promise:n}},{lie:37}],7:[function(e,t,r){"use strict";var n="undefined"!=typeof Uint8Array&&"undefined"!=typeof Uint16Array&&"undefined"!=typeof Uint32Array,i=e("pako"),s=e("./utils"),a=e("./stream/GenericWorker"),o=n?"uint8array":"array";function h(e,t){a.call(this,"FlateWorker/"+e),this._pako=null,this._pakoAction=e,this._pakoOptions=t,this.meta={}}r.magic="\b\0",s.inherits(h,a),h.prototype.processChunk=function(e){this.meta=e.meta,null===this._pako&&this._createPako(),this._pako.push(s.transformTo(o,e.data),!1)},h.prototype.flush=function(){a.prototype.flush.call(this),null===this._pako&&this._createPako(),this._pako.push([],!0)},h.prototype.cleanUp=function(){a.prototype.cleanUp.call(this),this._pako=null},h.prototype._createPako=function(){this._pako=new i[this._pakoAction]({raw:!0,level:this._pakoOptions.level||-1});var t=this;this._pako.onData=function(e){t.push({data:e,meta:t.meta})}},r.compressWorker=function(e){return new h("Deflate",e)},r.uncompressWorker=function(){return new h("Inflate",{})}},{"./stream/GenericWorker":28,"./utils":32,pako:38}],8:[function(e,t,r){"use strict";function A(e,t){var r,n="";for(r=0;r<t;r++)n+=String.fromCharCode(255&e),e>>>=8;return n}function n(e,t,r,n,i,s){var a,o,h=e.file,u=e.compression,l=s!==O.utf8encode,f=I.transformTo("string",s(h.name)),c=I.transformTo("string",O.utf8encode(h.name)),d=h.comment,p=I.transformTo("string",s(d)),m=I.transformTo("string",O.utf8encode(d)),_=c.length!==h.name.length,g=m.length!==d.length,b="",v="",y="",w=h.dir,k=h.date,x={crc32:0,compressedSize:0,uncompressedSize:0};t&&!r||(x.crc32=e.crc32,x.compressedSize=e.compressedSize,x.uncompressedSize=e.uncompressedSize);var S=0;t&&(S|=8),l||!_&&!g||(S|=2048);var z=0,C=0;w&&(z|=16),"UNIX"===i?(C=798,z|=function(e,t){var r=e;return e||(r=t?16893:33204),(65535&r)<<16}(h.unixPermissions,w)):(C=20,z|=function(e){return 63&(e||0)}(h.dosPermissions)),a=k.getUTCHours(),a<<=6,a|=k.getUTCMinutes(),a<<=5,a|=k.getUTCSeconds()/2,o=k.getUTCFullYear()-1980,o<<=4,o|=k.getUTCMonth()+1,o<<=5,o|=k.getUTCDate(),_&&(v=A(1,1)+A(B(f),4)+c,b+="up"+A(v.length,2)+v),g&&(y=A(1,1)+A(B(p),4)+m,b+="uc"+A(y.length,2)+y);var E="";return E+="\n\0",E+=A(S,2),E+=u.magic,E+=A(a,2),E+=A(o,2),E+=A(x.crc32,4),E+=A(x.compressedSize,4),E+=A(x.uncompressedSize,4),E+=A(f.length,2),E+=A(b.length,2),{fileRecord:R.LOCAL_FILE_HEADER+E+f+b,dirRecord:R.CENTRAL_FILE_HEADER+A(C,2)+E+A(p.length,2)+"\0\0\0\0"+A(z,4)+A(n,4)+f+b+p}}var I=e("../utils"),i=e("../stream/GenericWorker"),O=e("../utf8"),B=e("../crc32"),R=e("../signature");function s(e,t,r,n){i.call(this,"ZipFileWorker"),this.bytesWritten=0,this.zipComment=t,this.zipPlatform=r,this.encodeFileName=n,this.streamFiles=e,this.accumulate=!1,this.contentBuffer=[],this.dirRecords=[],this.currentSourceOffset=0,this.entriesCount=0,this.currentFile=null,this._sources=[]}I.inherits(s,i),s.prototype.push=function(e){var t=e.meta.percent||0,r=this.entriesCount,n=this._sources.length;this.accumulate?this.contentBuffer.push(e):(this.bytesWritten+=e.data.length,i.prototype.push.call(this,{data:e.data,meta:{currentFile:this.currentFile,percent:r?(t+100*(r-n-1))/r:100}}))},s.prototype.openedSource=function(e){this.currentSourceOffset=this.bytesWritten,this.currentFile=e.file.name;var t=this.streamFiles&&!e.file.dir;if(t){var r=n(e,t,!1,this.currentSourceOffset,this.zipPlatform,this.encodeFileName);this.push({data:r.fileRecord,meta:{percent:0}})}else this.accumulate=!0},s.prototype.closedSource=function(e){this.accumulate=!1;var t=this.streamFiles&&!e.file.dir,r=n(e,t,!0,this.currentSourceOffset,this.zipPlatform,this.encodeFileName);if(this.dirRecords.push(r.dirRecord),t)this.push({data:function(e){return R.DATA_DESCRIPTOR+A(e.crc32,4)+A(e.compressedSize,4)+A(e.uncompressedSize,4)}(e),meta:{percent:100}});else for(this.push({data:r.fileRecord,meta:{percent:0}});this.contentBuffer.length;)this.push(this.contentBuffer.shift());this.currentFile=null},s.prototype.flush=function(){for(var e=this.bytesWritten,t=0;t<this.dirRecords.length;t++)this.push({data:this.dirRecords[t],meta:{percent:100}});var r=this.bytesWritten-e,n=function(e,t,r,n,i){var s=I.transformTo("string",i(n));return R.CENTRAL_DIRECTORY_END+"\0\0\0\0"+A(e,2)+A(e,2)+A(t,4)+A(r,4)+A(s.length,2)+s}(this.dirRecords.length,r,e,this.zipComment,this.encodeFileName);this.push({data:n,meta:{percent:100}})},s.prototype.prepareNextSource=function(){this.previous=this._sources.shift(),this.openedSource(this.previous.streamInfo),this.isPaused?this.previous.pause():this.previous.resume()},s.prototype.registerPrevious=function(e){this._sources.push(e);var t=this;return e.on("data",function(e){t.processChunk(e)}),e.on("end",function(){t.closedSource(t.previous.streamInfo),t._sources.length?t.prepareNextSource():t.end()}),e.on("error",function(e){t.error(e)}),this},s.prototype.resume=function(){return!!i.prototype.resume.call(this)&&(!this.previous&&this._sources.length?(this.prepareNextSource(),!0):this.previous||this._sources.length||this.generatedError?void 0:(this.end(),!0))},s.prototype.error=function(e){var t=this._sources;if(!i.prototype.error.call(this,e))return!1;for(var r=0;r<t.length;r++)try{t[r].error(e)}catch(e){}return!0},s.prototype.lock=function(){i.prototype.lock.call(this);for(var e=this._sources,t=0;t<e.length;t++)e[t].lock()},t.exports=s},{"../crc32":4,"../signature":23,"../stream/GenericWorker":28,"../utf8":31,"../utils":32}],9:[function(e,t,r){"use strict";var u=e("../compressions"),n=e("./ZipFileWorker");r.generateWorker=function(e,a,t){var o=new n(a.streamFiles,t,a.platform,a.encodeFileName),h=0;try{e.forEach(function(e,t){h++;var r=function(e,t){var r=e||t,n=u[r];if(!n)throw new Error(r+" is not a valid compression method !");return n}(t.options.compression,a.compression),n=t.options.compressionOptions||a.compressionOptions||{},i=t.dir,s=t.date;t._compressWorker(r,n).withStreamInfo("file",{name:e,dir:i,date:s,comment:t.comment||"",unixPermissions:t.unixPermissions,dosPermissions:t.dosPermissions}).pipe(o)}),o.entriesCount=h}catch(e){o.error(e)}return o}},{"../compressions":3,"./ZipFileWorker":8}],10:[function(e,t,r){"use strict";function n(){if(!(this instanceof n))return new n;if(arguments.length)throw new Error("The constructor with parameters has been removed in JSZip 3.0, please check the upgrade guide.");this.files=Object.create(null),this.comment=null,this.root="",this.clone=function(){var e=new n;for(var t in this)"function"!=typeof this[t]&&(e[t]=this[t]);return e}}(n.prototype=e("./object")).loadAsync=e("./load"),n.support=e("./support"),n.defaults=e("./defaults"),n.version="3.10.1",n.loadAsync=function(e,t){return(new n).loadAsync(e,t)},n.external=e("./external"),t.exports=n},{"./defaults":5,"./external":6,"./load":11,"./object":15,"./support":30}],11:[function(e,t,r){"use strict";var u=e("./utils"),i=e("./external"),n=e("./utf8"),s=e("./zipEntries"),a=e("./stream/Crc32Probe"),l=e("./nodejsUtils");function f(n){return new i.Promise(function(e,t){var r=n.decompressed.getContentWorker().pipe(new a);r.on("error",function(e){t(e)}).on("end",function(){r.streamInfo.crc32!==n.decompressed.crc32?t(new Error("Corrupted zip : CRC32 mismatch")):e()}).resume()})}t.exports=function(e,o){var h=this;return o=u.extend(o||{},{base64:!1,checkCRC32:!1,optimizedBinaryString:!1,createFolders:!1,decodeFileName:n.utf8decode}),l.isNode&&l.isStream(e)?i.Promise.reject(new Error("JSZip can't accept a stream when loading a zip file.")):u.prepareContent("the loaded zip file",e,!0,o.optimizedBinaryString,o.base64).then(function(e){var t=new s(o);return t.load(e),t}).then(function(e){var t=[i.Promise.resolve(e)],r=e.files;if(o.checkCRC32)for(var n=0;n<r.length;n++)t.push(f(r[n]));return i.Promise.all(t)}).then(function(e){for(var t=e.shift(),r=t.files,n=0;n<r.length;n++){var i=r[n],s=i.fileNameStr,a=u.resolve(i.fileNameStr);h.file(a,i.decompressed,{binary:!0,optimizedBinaryString:!0,date:i.date,dir:i.dir,comment:i.fileCommentStr.length?i.fileCommentStr:null,unixPermissions:i.unixPermissions,dosPermissions:i.dosPermissions,createFolders:o.createFolders}),i.dir||(h.file(a).unsafeOriginalName=s)}return t.zipComment.length&&(h.comment=t.zipComment),h})}},{"./external":6,"./nodejsUtils":14,"./stream/Crc32Probe":25,"./utf8":31,"./utils":32,"./zipEntries":33}],12:[function(e,t,r){"use strict";var n=e("../utils"),i=e("../stream/GenericWorker");function s(e,t){i.call(this,"Nodejs stream input adapter for "+e),this._upstreamEnded=!1,this._bindStream(t)}n.inherits(s,i),s.prototype._bindStream=function(e){var t=this;(this._stream=e).pause(),e.on("data",function(e){t.push({data:e,meta:{percent:0}})}).on("error",function(e){t.isPaused?this.generatedError=e:t.error(e)}).on("end",function(){t.isPaused?t._upstreamEnded=!0:t.end()})},s.prototype.pause=function(){return!!i.prototype.pause.call(this)&&(this._stream.pause(),!0)},s.prototype.resume=function(){return!!i.prototype.resume.call(this)&&(this._upstreamEnded?this.end():this._stream.resume(),!0)},t.exports=s},{"../stream/GenericWorker":28,"../utils":32}],13:[function(e,t,r){"use strict";var i=e("readable-stream").Readable;function n(e,t,r){i.call(this,t),this._helper=e;var n=this;e.on("data",function(e,t){n.push(e)||n._helper.pause(),r&&r(t)}).on("error",function(e){n.emit("error",e)}).on("end",function(){n.push(null)})}e("../utils").inherits(n,i),n.prototype._read=function(){this._helper.resume()},t.exports=n},{"../utils":32,"readable-stream":16}],14:[function(e,t,r){"use strict";t.exports={isNode:"undefined"!=typeof Buffer,newBufferFrom:function(e,t){if(Buffer.from&&Buffer.from!==Uint8Array.from)return Buffer.from(e,t);if("number"==typeof e)throw new Error('The "data" argument must not be a number');return new Buffer(e,t)},allocBuffer:function(e){if(Buffer.alloc)return Buffer.alloc(e);var t=new Buffer(e);return t.fill(0),t},isBuffer:function(e){return Buffer.isBuffer(e)},isStream:function(e){return e&&"function"==typeof e.on&&"function"==typeof e.pause&&"function"==typeof e.resume}}},{}],15:[function(e,t,r){"use strict";function s(e,t,r){var n,i=u.getTypeOf(t),s=u.extend(r||{},f);s.date=s.date||new Date,null!==s.compression&&(s.compression=s.compression.toUpperCase()),"string"==typeof s.unixPermissions&&(s.unixPermissions=parseInt(s.unixPermissions,8)),s.unixPermissions&&16384&s.unixPermissions&&(s.dir=!0),s.dosPermissions&&16&s.dosPermissions&&(s.dir=!0),s.dir&&(e=g(e)),s.createFolders&&(n=_(e))&&b.call(this,n,!0);var a="string"===i&&!1===s.binary&&!1===s.base64;r&&void 0!==r.binary||(s.binary=!a),(t instanceof c&&0===t.uncompressedSize||s.dir||!t||0===t.length)&&(s.base64=!1,s.binary=!0,t="",s.compression="STORE",i="string");var o=null;o=t instanceof c||t instanceof l?t:p.isNode&&p.isStream(t)?new m(e,t):u.prepareContent(e,t,s.binary,s.optimizedBinaryString,s.base64);var h=new d(e,o,s);this.files[e]=h}var i=e("./utf8"),u=e("./utils"),l=e("./stream/GenericWorker"),a=e("./stream/StreamHelper"),f=e("./defaults"),c=e("./compressedObject"),d=e("./zipObject"),o=e("./generate"),p=e("./nodejsUtils"),m=e("./nodejs/NodejsStreamInputAdapter"),_=function(e){"/"===e.slice(-1)&&(e=e.substring(0,e.length-1));var t=e.lastIndexOf("/");return 0<t?e.substring(0,t):""},g=function(e){return"/"!==e.slice(-1)&&(e+="/"),e},b=function(e,t){return t=void 0!==t?t:f.createFolders,e=g(e),this.files[e]||s.call(this,e,null,{dir:!0,createFolders:t}),this.files[e]};function h(e){return"[object RegExp]"===Object.prototype.toString.call(e)}var n={load:function(){throw new Error("This method has been removed in JSZip 3.0, please check the upgrade guide.")},forEach:function(e){var t,r,n;for(t in this.files)n=this.files[t],(r=t.slice(this.root.length,t.length))&&t.slice(0,this.root.length)===this.root&&e(r,n)},filter:function(r){var n=[];return this.forEach(function(e,t){r(e,t)&&n.push(t)}),n},file:function(e,t,r){if(1!==arguments.length)return e=this.root+e,s.call(this,e,t,r),this;if(h(e)){var n=e;return this.filter(function(e,t){return!t.dir&&n.test(e)})}var i=this.files[this.root+e];return i&&!i.dir?i:null},folder:function(r){if(!r)return this;if(h(r))return this.filter(function(e,t){return t.dir&&r.test(e)});var e=this.root+r,t=b.call(this,e),n=this.clone();return n.root=t.name,n},remove:function(r){r=this.root+r;var e=this.files[r];if(e||("/"!==r.slice(-1)&&(r+="/"),e=this.files[r]),e&&!e.dir)delete this.files[r];else for(var t=this.filter(function(e,t){return t.name.slice(0,r.length)===r}),n=0;n<t.length;n++)delete this.files[t[n].name];return this},generate:function(){throw new Error("This method has been removed in JSZip 3.0, please check the upgrade guide.")},generateInternalStream:function(e){var t,r={};try{if((r=u.extend(e||{},{streamFiles:!1,compression:"STORE",compressionOptions:null,type:"",platform:"DOS",comment:null,mimeType:"application/zip",encodeFileName:i.utf8encode})).type=r.type.toLowerCase(),r.compression=r.compression.toUpperCase(),"binarystring"===r.type&&(r.type="string"),!r.type)throw new Error("No output type specified.");u.checkSupport(r.type),"darwin"!==r.platform&&"freebsd"!==r.platform&&"linux"!==r.platform&&"sunos"!==r.platform||(r.platform="UNIX"),"win32"===r.platform&&(r.platform="DOS");var n=r.comment||this.comment||"";t=o.generateWorker(this,r,n)}catch(e){(t=new l("error")).error(e)}return new a(t,r.type||"string",r.mimeType)},generateAsync:function(e,t){return this.generateInternalStream(e).accumulate(t)},generateNodeStream:function(e,t){return(e=e||{}).type||(e.type="nodebuffer"),this.generateInternalStream(e).toNodejsStream(t)}};t.exports=n},{"./compressedObject":2,"./defaults":5,"./generate":9,"./nodejs/NodejsStreamInputAdapter":12,"./nodejsUtils":14,"./stream/GenericWorker":28,"./stream/StreamHelper":29,"./utf8":31,"./utils":32,"./zipObject":35}],16:[function(e,t,r){"use strict";t.exports=e("stream")},{stream:void 0}],17:[function(e,t,r){"use strict";var n=e("./DataReader");function i(e){n.call(this,e);for(var t=0;t<this.data.length;t++)e[t]=255&e[t]}e("../utils").inherits(i,n),i.prototype.byteAt=function(e){return this.data[this.zero+e]},i.prototype.lastIndexOfSignature=function(e){for(var t=e.charCodeAt(0),r=e.charCodeAt(1),n=e.charCodeAt(2),i=e.charCodeAt(3),s=this.length-4;0<=s;--s)if(this.data[s]===t&&this.data[s+1]===r&&this.data[s+2]===n&&this.data[s+3]===i)return s-this.zero;return-1},i.prototype.readAndCheckSignature=function(e){var t=e.charCodeAt(0),r=e.charCodeAt(1),n=e.charCodeAt(2),i=e.charCodeAt(3),s=this.readData(4);return t===s[0]&&r===s[1]&&n===s[2]&&i===s[3]},i.prototype.readData=function(e){if(this.checkOffset(e),0===e)return[];var t=this.data.slice(this.zero+this.index,this.zero+this.index+e);return this.index+=e,t},t.exports=i},{"../utils":32,"./DataReader":18}],18:[function(e,t,r){"use strict";var n=e("../utils");function i(e){this.data=e,this.length=e.length,this.index=0,this.zero=0}i.prototype={checkOffset:function(e){this.checkIndex(this.index+e)},checkIndex:function(e){if(this.length<this.zero+e||e<0)throw new Error("End of data reached (data length = "+this.length+", asked index = "+e+"). Corrupted zip ?")},setIndex:function(e){this.checkIndex(e),this.index=e},skip:function(e){this.setIndex(this.index+e)},byteAt:function(){},readInt:function(e){var t,r=0;for(this.checkOffset(e),t=this.index+e-1;t>=this.index;t--)r=(r<<8)+this.byteAt(t);return this.index+=e,r},readString:function(e){return n.transformTo("string",this.readData(e))},readData:function(){},lastIndexOfSignature:function(){},readAndCheckSignature:function(){},readDate:function(){var e=this.readInt(4);return new Date(Date.UTC(1980+(e>>25&127),(e>>21&15)-1,e>>16&31,e>>11&31,e>>5&63,(31&e)<<1))}},t.exports=i},{"../utils":32}],19:[function(e,t,r){"use strict";var n=e("./Uint8ArrayReader");function i(e){n.call(this,e)}e("../utils").inherits(i,n),i.prototype.readData=function(e){this.checkOffset(e);var t=this.data.slice(this.zero+this.index,this.zero+this.index+e);return this.index+=e,t},t.exports=i},{"../utils":32,"./Uint8ArrayReader":21}],20:[function(e,t,r){"use strict";var n=e("./DataReader");function i(e){n.call(this,e)}e("../utils").inherits(i,n),i.prototype.byteAt=function(e){return this.data.charCodeAt(this.zero+e)},i.prototype.lastIndexOfSignature=function(e){return this.data.lastIndexOf(e)-this.zero},i.prototype.readAndCheckSignature=function(e){return e===this.readData(4)},i.prototype.readData=function(e){this.checkOffset(e);var t=this.data.slice(this.zero+this.index,this.zero+this.index+e);return this.index+=e,t},t.exports=i},{"../utils":32,"./DataReader":18}],21:[function(e,t,r){"use strict";var n=e("./ArrayReader");function i(e){n.call(this,e)}e("../utils").inherits(i,n),i.prototype.readData=function(e){if(this.checkOffset(e),0===e)return new Uint8Array(0);var t=this.data.subarray(this.zero+this.index,this.zero+this.index+e);return this.index+=e,t},t.exports=i},{"../utils":32,"./ArrayReader":17}],22:[function(e,t,r){"use strict";var n=e("../utils"),i=e("../support"),s=e("./ArrayReader"),a=e("./StringReader"),o=e("./NodeBufferReader"),h=e("./Uint8ArrayReader");t.exports=function(e){var t=n.getTypeOf(e);return n.checkSupport(t),"string"!==t||i.uint8array?"nodebuffer"===t?new o(e):i.uint8array?new h(n.transformTo("uint8array",e)):new s(n.transformTo("array",e)):new a(e)}},{"../support":30,"../utils":32,"./ArrayReader":17,"./NodeBufferReader":19,"./StringReader":20,"./Uint8ArrayReader":21}],23:[function(e,t,r){"use strict";r.LOCAL_FILE_HEADER="PK",r.CENTRAL_FILE_HEADER="PK",r.CENTRAL_DIRECTORY_END="PK",r.ZIP64_CENTRAL_DIRECTORY_LOCATOR="PK",r.ZIP64_CENTRAL_DIRECTORY_END="PK",r.DATA_DESCRIPTOR="PK\b"},{}],24:[function(e,t,r){"use strict";var n=e("./GenericWorker"),i=e("../utils");function s(e){n.call(this,"ConvertWorker to "+e),this.destType=e}i.inherits(s,n),s.prototype.processChunk=function(e){this.push({data:i.transformTo(this.destType,e.data),meta:e.meta})},t.exports=s},{"../utils":32,"./GenericWorker":28}],25:[function(e,t,r){"use strict";var n=e("./GenericWorker"),i=e("../crc32");function s(){n.call(this,"Crc32Probe"),this.withStreamInfo("crc32",0)}e("../utils").inherits(s,n),s.prototype.processChunk=function(e){this.streamInfo.crc32=i(e.data,this.streamInfo.crc32||0),this.push(e)},t.exports=s},{"../crc32":4,"../utils":32,"./GenericWorker":28}],26:[function(e,t,r){"use strict";var n=e("../utils"),i=e("./GenericWorker");function s(e){i.call(this,"DataLengthProbe for "+e),this.propName=e,this.withStreamInfo(e,0)}n.inherits(s,i),s.prototype.processChunk=function(e){if(e){var t=this.streamInfo[this.propName]||0;this.streamInfo[this.propName]=t+e.data.length}i.prototype.processChunk.call(this,e)},t.exports=s},{"../utils":32,"./GenericWorker":28}],27:[function(e,t,r){"use strict";var n=e("../utils"),i=e("./GenericWorker");function s(e){i.call(this,"DataWorker");var t=this;this.dataIsReady=!1,this.index=0,this.max=0,this.data=null,this.type="",this._tickScheduled=!1,e.then(function(e){t.dataIsReady=!0,t.data=e,t.max=e&&e.length||0,t.type=n.getTypeOf(e),t.isPaused||t._tickAndRepeat()},function(e){t.error(e)})}n.inherits(s,i),s.prototype.cleanUp=function(){i.prototype.cleanUp.call(this),this.data=null},s.prototype.resume=function(){return!!i.prototype.resume.call(this)&&(!this._tickScheduled&&this.dataIsReady&&(this._tickScheduled=!0,n.delay(this._tickAndRepeat,[],this)),!0)},s.prototype._tickAndRepeat=function(){this._tickScheduled=!1,this.isPaused||this.isFinished||(this._tick(),this.isFinished||(n.delay(this._tickAndRepeat,[],this),this._tickScheduled=!0))},s.prototype._tick=function(){if(this.isPaused||this.isFinished)return!1;var e=null,t=Math.min(this.max,this.index+16384);if(this.index>=this.max)return this.end();switch(this.type){case"string":e=this.data.substring(this.index,t);break;case"uint8array":e=this.data.subarray(this.index,t);break;case"array":case"nodebuffer":e=this.data.slice(this.index,t)}return this.index=t,this.push({data:e,meta:{percent:this.max?this.index/this.max*100:0}})},t.exports=s},{"../utils":32,"./GenericWorker":28}],28:[function(e,t,r){"use strict";function n(e){this.name=e||"default",this.streamInfo={},this.generatedError=null,this.extraStreamInfo={},this.isPaused=!0,this.isFinished=!1,this.isLocked=!1,this._listeners={data:[],end:[],error:[]},this.previous=null}n.prototype={push:function(e){this.emit("data",e)},end:function(){if(this.isFinished)return!1;this.flush();try{this.emit("end"),this.cleanUp(),this.isFinished=!0}catch(e){this.emit("error",e)}return!0},error:function(e){return!this.isFinished&&(this.isPaused?this.generatedError=e:(this.isFinished=!0,this.emit("error",e),this.previous&&this.previous.error(e),this.cleanUp()),!0)},on:function(e,t){return this._listeners[e].push(t),this},cleanUp:function(){this.streamInfo=this.generatedError=this.extraStreamInfo=null,this._listeners=[]},emit:function(e,t){if(this._listeners[e])for(var r=0;r<this._listeners[e].length;r++)this._listeners[e][r].call(this,t)},pipe:function(e){return e.registerPrevious(this)},registerPrevious:function(e){if(this.isLocked)throw new Error("The stream '"+this+"' has already been used.");this.streamInfo=e.streamInfo,this.mergeStreamInfo(),this.previous=e;var t=this;return e.on("data",function(e){t.processChunk(e)}),e.on("end",function(){t.end()}),e.on("error",function(e){t.error(e)}),this},pause:function(){return!this.isPaused&&!this.isFinished&&(this.isPaused=!0,this.previous&&this.previous.pause(),!0)},resume:function(){if(!this.isPaused||this.isFinished)return!1;var e=this.isPaused=!1;return this.generatedError&&(this.error(this.generatedError),e=!0),this.previous&&this.previous.resume(),!e},flush:function(){},processChunk:function(e){this.push(e)},withStreamInfo:function(e,t){return this.extraStreamInfo[e]=t,this.mergeStreamInfo(),this},mergeStreamInfo:function(){for(var e in this.extraStreamInfo)Object.prototype.hasOwnProperty.call(this.extraStreamInfo,e)&&(this.streamInfo[e]=this.extraStreamInfo[e])},lock:function(){if(this.isLocked)throw new Error("The stream '"+this+"' has already been used.");this.isLocked=!0,this.previous&&this.previous.lock()},toString:function(){var e="Worker "+this.name;return this.previous?this.previous+" -> "+e:e}},t.exports=n},{}],29:[function(e,t,r){"use strict";var h=e("../utils"),i=e("./ConvertWorker"),s=e("./GenericWorker"),u=e("../base64"),n=e("../support"),a=e("../external"),o=null;if(n.nodestream)try{o=e("../nodejs/NodejsStreamOutputAdapter")}catch(e){}function l(e,o){return new a.Promise(function(t,r){var n=[],i=e._internalType,s=e._outputType,a=e._mimeType;e.on("data",function(e,t){n.push(e),o&&o(t)}).on("error",function(e){n=[],r(e)}).on("end",function(){try{var e=function(e,t,r){switch(e){case"blob":return h.newBlob(h.transformTo("arraybuffer",t),r);case"base64":return u.encode(t);default:return h.transformTo(e,t)}}(s,function(e,t){var r,n=0,i=null,s=0;for(r=0;r<t.length;r++)s+=t[r].length;switch(e){case"string":return t.join("");case"array":return Array.prototype.concat.apply([],t);case"uint8array":for(i=new Uint8Array(s),r=0;r<t.length;r++)i.set(t[r],n),n+=t[r].length;return i;case"nodebuffer":return Buffer.concat(t);default:throw new Error("concat : unsupported type '"+e+"'")}}(i,n),a);t(e)}catch(e){r(e)}n=[]}).resume()})}function f(e,t,r){var n=t;switch(t){case"blob":case"arraybuffer":n="uint8array";break;case"base64":n="string"}try{this._internalType=n,this._outputType=t,this._mimeType=r,h.checkSupport(n),this._worker=e.pipe(new i(n)),e.lock()}catch(e){this._worker=new s("error"),this._worker.error(e)}}f.prototype={accumulate:function(e){return l(this,e)},on:function(e,t){var r=this;return"data"===e?this._worker.on(e,function(e){t.call(r,e.data,e.meta)}):this._worker.on(e,function(){h.delay(t,arguments,r)}),this},resume:function(){return h.delay(this._worker.resume,[],this._worker),this},pause:function(){return this._worker.pause(),this},toNodejsStream:function(e){if(h.checkSupport("nodestream"),"nodebuffer"!==this._outputType)throw new Error(this._outputType+" is not supported by this method");return new o(this,{objectMode:"nodebuffer"!==this._outputType},e)}},t.exports=f},{"../base64":1,"../external":6,"../nodejs/NodejsStreamOutputAdapter":13,"../support":30,"../utils":32,"./ConvertWorker":24,"./GenericWorker":28}],30:[function(e,t,r){"use strict";if(r.base64=!0,r.array=!0,r.string=!0,r.arraybuffer="undefined"!=typeof ArrayBuffer&&"undefined"!=typeof Uint8Array,r.nodebuffer="undefined"!=typeof Buffer,r.uint8array="undefined"!=typeof Uint8Array,"undefined"==typeof ArrayBuffer)r.blob=!1;else{var n=new ArrayBuffer(0);try{r.blob=0===new Blob([n],{type:"application/zip"}).size}catch(e){try{var i=new(self.BlobBuilder||self.WebKitBlobBuilder||self.MozBlobBuilder||self.MSBlobBuilder);i.append(n),r.blob=0===i.getBlob("application/zip").size}catch(e){r.blob=!1}}}try{r.nodestream=!!e("readable-stream").Readable}catch(e){r.nodestream=!1}},{"readable-stream":16}],31:[function(e,t,s){"use strict";for(var o=e("./utils"),h=e("./support"),r=e("./nodejsUtils"),n=e("./stream/GenericWorker"),u=new Array(256),i=0;i<256;i++)u[i]=252<=i?6:248<=i?5:240<=i?4:224<=i?3:192<=i?2:1;u[254]=u[254]=1;function a(){n.call(this,"utf-8 decode"),this.leftOver=null}function l(){n.call(this,"utf-8 encode")}s.utf8encode=function(e){return h.nodebuffer?r.newBufferFrom(e,"utf-8"):function(e){var t,r,n,i,s,a=e.length,o=0;for(i=0;i<a;i++)55296==(64512&(r=e.charCodeAt(i)))&&i+1<a&&56320==(64512&(n=e.charCodeAt(i+1)))&&(r=65536+(r-55296<<10)+(n-56320),i++),o+=r<128?1:r<2048?2:r<65536?3:4;for(t=h.uint8array?new Uint8Array(o):new Array(o),i=s=0;s<o;i++)55296==(64512&(r=e.charCodeAt(i)))&&i+1<a&&56320==(64512&(n=e.charCodeAt(i+1)))&&(r=65536+(r-55296<<10)+(n-56320),i++),r<128?t[s++]=r:(r<2048?t[s++]=192|r>>>6:(r<65536?t[s++]=224|r>>>12:(t[s++]=240|r>>>18,t[s++]=128|r>>>12&63),t[s++]=128|r>>>6&63),t[s++]=128|63&r);return t}(e)},s.utf8decode=function(e){return h.nodebuffer?o.transformTo("nodebuffer",e).toString("utf-8"):function(e){var t,r,n,i,s=e.length,a=new Array(2*s);for(t=r=0;t<s;)if((n=e[t++])<128)a[r++]=n;else if(4<(i=u[n]))a[r++]=65533,t+=i-1;else{for(n&=2===i?31:3===i?15:7;1<i&&t<s;)n=n<<6|63&e[t++],i--;1<i?a[r++]=65533:n<65536?a[r++]=n:(n-=65536,a[r++]=55296|n>>10&1023,a[r++]=56320|1023&n)}return a.length!==r&&(a.subarray?a=a.subarray(0,r):a.length=r),o.applyFromCharCode(a)}(e=o.transformTo(h.uint8array?"uint8array":"array",e))},o.inherits(a,n),a.prototype.processChunk=function(e){var t=o.transformTo(h.uint8array?"uint8array":"array",e.data);if(this.leftOver&&this.leftOver.length){if(h.uint8array){var r=t;(t=new Uint8Array(r.length+this.leftOver.length)).set(this.leftOver,0),t.set(r,this.leftOver.length)}else t=this.leftOver.concat(t);this.leftOver=null}var n=function(e,t){var r;for((t=t||e.length)>e.length&&(t=e.length),r=t-1;0<=r&&128==(192&e[r]);)r--;return r<0?t:0===r?t:r+u[e[r]]>t?r:t}(t),i=t;n!==t.length&&(h.uint8array?(i=t.subarray(0,n),this.leftOver=t.subarray(n,t.length)):(i=t.slice(0,n),this.leftOver=t.slice(n,t.length))),this.push({data:s.utf8decode(i),meta:e.meta})},a.prototype.flush=function(){this.leftOver&&this.leftOver.length&&(this.push({data:s.utf8decode(this.leftOver),meta:{}}),this.leftOver=null)},s.Utf8DecodeWorker=a,o.inherits(l,n),l.prototype.processChunk=function(e){this.push({data:s.utf8encode(e.data),meta:e.meta})},s.Utf8EncodeWorker=l},{"./nodejsUtils":14,"./stream/GenericWorker":28,"./support":30,"./utils":32}],32:[function(e,t,a){"use strict";var o=e("./support"),h=e("./base64"),r=e("./nodejsUtils"),u=e("./external");function n(e){return e}function l(e,t){for(var r=0;r<e.length;++r)t[r]=255&e.charCodeAt(r);return t}e("setimmediate"),a.newBlob=function(t,r){a.checkSupport("blob");try{return new Blob([t],{type:r})}catch(e){try{var n=new(self.BlobBuilder||self.WebKitBlobBuilder||self.MozBlobBuilder||self.MSBlobBuilder);return n.append(t),n.getBlob(r)}catch(e){throw new Error("Bug : can't construct the Blob.")}}};var i={stringifyByChunk:function(e,t,r){var n=[],i=0,s=e.length;if(s<=r)return String.fromCharCode.apply(null,e);for(;i<s;)"array"===t||"nodebuffer"===t?n.push(String.fromCharCode.apply(null,e.slice(i,Math.min(i+r,s)))):n.push(String.fromCharCode.apply(null,e.subarray(i,Math.min(i+r,s)))),i+=r;return n.join("")},stringifyByChar:function(e){for(var t="",r=0;r<e.length;r++)t+=String.fromCharCode(e[r]);return t},applyCanBeUsed:{uint8array:function(){try{return o.uint8array&&1===String.fromCharCode.apply(null,new Uint8Array(1)).length}catch(e){return!1}}(),nodebuffer:function(){try{return o.nodebuffer&&1===String.fromCharCode.apply(null,r.allocBuffer(1)).length}catch(e){return!1}}()}};function s(e){var t=65536,r=a.getTypeOf(e),n=!0;if("uint8array"===r?n=i.applyCanBeUsed.uint8array:"nodebuffer"===r&&(n=i.applyCanBeUsed.nodebuffer),n)for(;1<t;)try{return i.stringifyByChunk(e,r,t)}catch(e){t=Math.floor(t/2)}return i.stringifyByChar(e)}function f(e,t){for(var r=0;r<e.length;r++)t[r]=e[r];return t}a.applyFromCharCode=s;var c={};c.string={string:n,array:function(e){return l(e,new Array(e.length))},arraybuffer:function(e){return c.string.uint8array(e).buffer},uint8array:function(e){return l(e,new Uint8Array(e.length))},nodebuffer:function(e){return l(e,r.allocBuffer(e.length))}},c.array={string:s,array:n,arraybuffer:function(e){return new Uint8Array(e).buffer},uint8array:function(e){return new Uint8Array(e)},nodebuffer:function(e){return r.newBufferFrom(e)}},c.arraybuffer={string:function(e){return s(new Uint8Array(e))},array:function(e){return f(new Uint8Array(e),new Array(e.byteLength))},arraybuffer:n,uint8array:function(e){return new Uint8Array(e)},nodebuffer:function(e){return r.newBufferFrom(new Uint8Array(e))}},c.uint8array={string:s,array:function(e){return f(e,new Array(e.length))},arraybuffer:function(e){return e.buffer},uint8array:n,nodebuffer:function(e){return r.newBufferFrom(e)}},c.nodebuffer={string:s,array:function(e){return f(e,new Array(e.length))},arraybuffer:function(e){return c.nodebuffer.uint8array(e).buffer},uint8array:function(e){return f(e,new Uint8Array(e.length))},nodebuffer:n},a.transformTo=function(e,t){if(t=t||"",!e)return t;a.checkSupport(e);var r=a.getTypeOf(t);return c[r][e](t)},a.resolve=function(e){for(var t=e.split("/"),r=[],n=0;n<t.length;n++){var i=t[n];"."===i||""===i&&0!==n&&n!==t.length-1||(".."===i?r.pop():r.push(i))}return r.join("/")},a.getTypeOf=function(e){return"string"==typeof e?"string":"[object Array]"===Object.prototype.toString.call(e)?"array":o.nodebuffer&&r.isBuffer(e)?"nodebuffer":o.uint8array&&e instanceof Uint8Array?"uint8array":o.arraybuffer&&e instanceof ArrayBuffer?"arraybuffer":void 0},a.checkSupport=function(e){if(!o[e.toLowerCase()])throw new Error(e+" is not supported by this platform")},a.MAX_VALUE_16BITS=65535,a.MAX_VALUE_32BITS=-1,a.pretty=function(e){var t,r,n="";for(r=0;r<(e||"").length;r++)n+="\\x"+((t=e.charCodeAt(r))<16?"0":"")+t.toString(16).toUpperCase();return n},a.delay=function(e,t,r){setImmediate(function(){e.apply(r||null,t||[])})},a.inherits=function(e,t){function r(){}r.prototype=t.prototype,e.prototype=new r},a.extend=function(){var e,t,r={};for(e=0;e<arguments.length;e++)for(t in arguments[e])Object.prototype.hasOwnProperty.call(arguments[e],t)&&void 0===r[t]&&(r[t]=arguments[e][t]);return r},a.prepareContent=function(r,e,n,i,s){return u.Promise.resolve(e).then(function(n){return o.blob&&(n instanceof Blob||-1!==["[object File]","[object Blob]"].indexOf(Object.prototype.toString.call(n)))&&"undefined"!=typeof FileReader?new u.Promise(function(t,r){var e=new FileReader;e.onload=function(e){t(e.target.result)},e.onerror=function(e){r(e.target.error)},e.readAsArrayBuffer(n)}):n}).then(function(e){var t=a.getTypeOf(e);return t?("arraybuffer"===t?e=a.transformTo("uint8array",e):"string"===t&&(s?e=h.decode(e):n&&!0!==i&&(e=function(e){return l(e,o.uint8array?new Uint8Array(e.length):new Array(e.length))}(e))),e):u.Promise.reject(new Error("Can't read the data of '"+r+"'. Is it in a supported JavaScript type (String, Blob, ArrayBuffer, etc) ?"))})}},{"./base64":1,"./external":6,"./nodejsUtils":14,"./support":30,setimmediate:54}],33:[function(e,t,r){"use strict";var n=e("./reader/readerFor"),i=e("./utils"),s=e("./signature"),a=e("./zipEntry"),o=e("./support");function h(e){this.files=[],this.loadOptions=e}h.prototype={checkSignature:function(e){if(!this.reader.readAndCheckSignature(e)){this.reader.index-=4;var t=this.reader.readString(4);throw new Error("Corrupted zip or bug: unexpected signature ("+i.pretty(t)+", expected "+i.pretty(e)+")")}},isSignature:function(e,t){var r=this.reader.index;this.reader.setIndex(e);var n=this.reader.readString(4)===t;return this.reader.setIndex(r),n},readBlockEndOfCentral:function(){this.diskNumber=this.reader.readInt(2),this.diskWithCentralDirStart=this.reader.readInt(2),this.centralDirRecordsOnThisDisk=this.reader.readInt(2),this.centralDirRecords=this.reader.readInt(2),this.centralDirSize=this.reader.readInt(4),this.centralDirOffset=this.reader.readInt(4),this.zipCommentLength=this.reader.readInt(2);var e=this.reader.readData(this.zipCommentLength),t=o.uint8array?"uint8array":"array",r=i.transformTo(t,e);this.zipComment=this.loadOptions.decodeFileName(r)},readBlockZip64EndOfCentral:function(){this.zip64EndOfCentralSize=this.reader.readInt(8),this.reader.skip(4),this.diskNumber=this.reader.readInt(4),this.diskWithCentralDirStart=this.reader.readInt(4),this.centralDirRecordsOnThisDisk=this.reader.readInt(8),this.centralDirRecords=this.reader.readInt(8),this.centralDirSize=this.reader.readInt(8),this.centralDirOffset=this.reader.readInt(8),this.zip64ExtensibleData={};for(var e,t,r,n=this.zip64EndOfCentralSize-44;0<n;)e=this.reader.readInt(2),t=this.reader.readInt(4),r=this.reader.readData(t),this.zip64ExtensibleData[e]={id:e,length:t,value:r}},readBlockZip64EndOfCentralLocator:function(){if(this.diskWithZip64CentralDirStart=this.reader.readInt(4),this.relativeOffsetEndOfZip64CentralDir=this.reader.readInt(8),this.disksCount=this.reader.readInt(4),1<this.disksCount)throw new Error("Multi-volumes zip are not supported")},readLocalFiles:function(){var e,t;for(e=0;e<this.files.length;e++)t=this.files[e],this.reader.setIndex(t.localHeaderOffset),this.checkSignature(s.LOCAL_FILE_HEADER),t.readLocalPart(this.reader),t.handleUTF8(),t.processAttributes()},readCentralDir:function(){var e;for(this.reader.setIndex(this.centralDirOffset);this.reader.readAndCheckSignature(s.CENTRAL_FILE_HEADER);)(e=new a({zip64:this.zip64},this.loadOptions)).readCentralPart(this.reader),this.files.push(e);if(this.centralDirRecords!==this.files.length&&0!==this.centralDirRecords&&0===this.files.length)throw new Error("Corrupted zip or bug: expected "+this.centralDirRecords+" records in central dir, got "+this.files.length)},readEndOfCentral:function(){var e=this.reader.lastIndexOfSignature(s.CENTRAL_DIRECTORY_END);if(e<0)throw!this.isSignature(0,s.LOCAL_FILE_HEADER)?new Error("Can't find end of central directory : is this a zip file ? If it is, see https://stuk.github.io/jszip/documentation/howto/read_zip.html"):new Error("Corrupted zip: can't find end of central directory");this.reader.setIndex(e);var t=e;if(this.checkSignature(s.CENTRAL_DIRECTORY_END),this.readBlockEndOfCentral(),this.diskNumber===i.MAX_VALUE_16BITS||this.diskWithCentralDirStart===i.MAX_VALUE_16BITS||this.centralDirRecordsOnThisDisk===i.MAX_VALUE_16BITS||this.centralDirRecords===i.MAX_VALUE_16BITS||this.centralDirSize===i.MAX_VALUE_32BITS||this.centralDirOffset===i.MAX_VALUE_32BITS){if(this.zip64=!0,(e=this.reader.lastIndexOfSignature(s.ZIP64_CENTRAL_DIRECTORY_LOCATOR))<0)throw new Error("Corrupted zip: can't find the ZIP64 end of central directory locator");if(this.reader.setIndex(e),this.checkSignature(s.ZIP64_CENTRAL_DIRECTORY_LOCATOR),this.readBlockZip64EndOfCentralLocator(),!this.isSignature(this.relativeOffsetEndOfZip64CentralDir,s.ZIP64_CENTRAL_DIRECTORY_END)&&(this.relativeOffsetEndOfZip64CentralDir=this.reader.lastIndexOfSignature(s.ZIP64_CENTRAL_DIRECTORY_END),this.relativeOffsetEndOfZip64CentralDir<0))throw new Error("Corrupted zip: can't find the ZIP64 end of central directory");this.reader.setIndex(this.relativeOffsetEndOfZip64CentralDir),this.checkSignature(s.ZIP64_CENTRAL_DIRECTORY_END),this.readBlockZip64EndOfCentral()}var r=this.centralDirOffset+this.centralDirSize;this.zip64&&(r+=20,r+=12+this.zip64EndOfCentralSize);var n=t-r;if(0<n)this.isSignature(t,s.CENTRAL_FILE_HEADER)||(this.reader.zero=n);else if(n<0)throw new Error("Corrupted zip: missing "+Math.abs(n)+" bytes.")},prepareReader:function(e){this.reader=n(e)},load:function(e){this.prepareReader(e),this.readEndOfCentral(),this.readCentralDir(),this.readLocalFiles()}},t.exports=h},{"./reader/readerFor":22,"./signature":23,"./support":30,"./utils":32,"./zipEntry":34}],34:[function(e,t,r){"use strict";var n=e("./reader/readerFor"),s=e("./utils"),i=e("./compressedObject"),a=e("./crc32"),o=e("./utf8"),h=e("./compressions"),u=e("./support");function l(e,t){this.options=e,this.loadOptions=t}l.prototype={isEncrypted:function(){return 1==(1&this.bitFlag)},useUTF8:function(){return 2048==(2048&this.bitFlag)},readLocalPart:function(e){var t,r;if(e.skip(22),this.fileNameLength=e.readInt(2),r=e.readInt(2),this.fileName=e.readData(this.fileNameLength),e.skip(r),-1===this.compressedSize||-1===this.uncompressedSize)throw new Error("Bug or corrupted zip : didn't get enough information from the central directory (compressedSize === -1 || uncompressedSize === -1)");if(null===(t=function(e){for(var t in h)if(Object.prototype.hasOwnProperty.call(h,t)&&h[t].magic===e)return h[t];return null}(this.compressionMethod)))throw new Error("Corrupted zip : compression "+s.pretty(this.compressionMethod)+" unknown (inner file : "+s.transformTo("string",this.fileName)+")");this.decompressed=new i(this.compressedSize,this.uncompressedSize,this.crc32,t,e.readData(this.compressedSize))},readCentralPart:function(e){this.versionMadeBy=e.readInt(2),e.skip(2),this.bitFlag=e.readInt(2),this.compressionMethod=e.readString(2),this.date=e.readDate(),this.crc32=e.readInt(4),this.compressedSize=e.readInt(4),this.uncompressedSize=e.readInt(4);var t=e.readInt(2);if(this.extraFieldsLength=e.readInt(2),this.fileCommentLength=e.readInt(2),this.diskNumberStart=e.readInt(2),this.internalFileAttributes=e.readInt(2),this.externalFileAttributes=e.readInt(4),this.localHeaderOffset=e.readInt(4),this.isEncrypted())throw new Error("Encrypted zip are not supported");e.skip(t),this.readExtraFields(e),this.parseZIP64ExtraField(e),this.fileComment=e.readData(this.fileCommentLength)},processAttributes:function(){this.unixPermissions=null,this.dosPermissions=null;var e=this.versionMadeBy>>8;this.dir=!!(16&this.externalFileAttributes),0==e&&(this.dosPermissions=63&this.externalFileAttributes),3==e&&(this.unixPermissions=this.externalFileAttributes>>16&65535),this.dir||"/"!==this.fileNameStr.slice(-1)||(this.dir=!0)},parseZIP64ExtraField:function(){if(this.extraFields[1]){var e=n(this.extraFields[1].value);this.uncompressedSize===s.MAX_VALUE_32BITS&&(this.uncompressedSize=e.readInt(8)),this.compressedSize===s.MAX_VALUE_32BITS&&(this.compressedSize=e.readInt(8)),this.localHeaderOffset===s.MAX_VALUE_32BITS&&(this.localHeaderOffset=e.readInt(8)),this.diskNumberStart===s.MAX_VALUE_32BITS&&(this.diskNumberStart=e.readInt(4))}},readExtraFields:function(e){var t,r,n,i=e.index+this.extraFieldsLength;for(this.extraFields||(this.extraFields={});e.index+4<i;)t=e.readInt(2),r=e.readInt(2),n=e.readData(r),this.extraFields[t]={id:t,length:r,value:n};e.setIndex(i)},handleUTF8:function(){var e=u.uint8array?"uint8array":"array";if(this.useUTF8())this.fileNameStr=o.utf8decode(this.fileName),this.fileCommentStr=o.utf8decode(this.fileComment);else{var t=this.findExtraFieldUnicodePath();if(null!==t)this.fileNameStr=t;else{var r=s.transformTo(e,this.fileName);this.fileNameStr=this.loadOptions.decodeFileName(r)}var n=this.findExtraFieldUnicodeComment();if(null!==n)this.fileCommentStr=n;else{var i=s.transformTo(e,this.fileComment);this.fileCommentStr=this.loadOptions.decodeFileName(i)}}},findExtraFieldUnicodePath:function(){var e=this.extraFields[28789];if(e){var t=n(e.value);return 1!==t.readInt(1)?null:a(this.fileName)!==t.readInt(4)?null:o.utf8decode(t.readData(e.length-5))}return null},findExtraFieldUnicodeComment:function(){var e=this.extraFields[25461];if(e){var t=n(e.value);return 1!==t.readInt(1)?null:a(this.fileComment)!==t.readInt(4)?null:o.utf8decode(t.readData(e.length-5))}return null}},t.exports=l},{"./compressedObject":2,"./compressions":3,"./crc32":4,"./reader/readerFor":22,"./support":30,"./utf8":31,"./utils":32}],35:[function(e,t,r){"use strict";function n(e,t,r){this.name=e,this.dir=r.dir,this.date=r.date,this.comment=r.comment,this.unixPermissions=r.unixPermissions,this.dosPermissions=r.dosPermissions,this._data=t,this._dataBinary=r.binary,this.options={compression:r.compression,compressionOptions:r.compressionOptions}}var s=e("./stream/StreamHelper"),i=e("./stream/DataWorker"),a=e("./utf8"),o=e("./compressedObject"),h=e("./stream/GenericWorker");n.prototype={internalStream:function(e){var t=null,r="string";try{if(!e)throw new Error("No output type specified.");var n="string"===(r=e.toLowerCase())||"text"===r;"binarystring"!==r&&"text"!==r||(r="string"),t=this._decompressWorker();var i=!this._dataBinary;i&&!n&&(t=t.pipe(new a.Utf8EncodeWorker)),!i&&n&&(t=t.pipe(new a.Utf8DecodeWorker))}catch(e){(t=new h("error")).error(e)}return new s(t,r,"")},async:function(e,t){return this.internalStream(e).accumulate(t)},nodeStream:function(e,t){return this.internalStream(e||"nodebuffer").toNodejsStream(t)},_compressWorker:function(e,t){if(this._data instanceof o&&this._data.compression.magic===e.magic)return this._data.getCompressedWorker();var r=this._decompressWorker();return this._dataBinary||(r=r.pipe(new a.Utf8EncodeWorker)),o.createWorkerFrom(r,e,t)},_decompressWorker:function(){return this._data instanceof o?this._data.getContentWorker():this._data instanceof h?this._data:new i(this._data)}};for(var u=["asText","asBinary","asNodeBuffer","asUint8Array","asArrayBuffer"],l=function(){throw new Error("This method has been removed in JSZip 3.0, please check the upgrade guide.")},f=0;f<u.length;f++)n.prototype[u[f]]=l;t.exports=n},{"./compressedObject":2,"./stream/DataWorker":27,"./stream/GenericWorker":28,"./stream/StreamHelper":29,"./utf8":31}],36:[function(e,l,t){(function(t){"use strict";var r,n,e=t.MutationObserver||t.WebKitMutationObserver;if(e){var i=0,s=new e(u),a=t.document.createTextNode("");s.observe(a,{characterData:!0}),r=function(){a.data=i=++i%2}}else if(t.setImmediate||void 0===t.MessageChannel)r=function(){setTimeout(u,0)};else{var o=new t.MessageChannel;o.port1.onmessage=u,r=function(){o.port2.postMessage(0)}}var h=[];function u(){var e,t;n=!0;for(var r=h.length;r;){for(t=h,h=[],e=-1;++e<r;)t[e]();r=h.length}n=!1}l.exports=function(e){1!==h.push(e)||n||r()}}).call(this,"undefined"!=typeof global?global:"undefined"!=typeof self?self:"undefined"!=typeof window?window:{})},{}],37:[function(e,t,r){"use strict";var i=e("immediate");function u(){}var l={},s=["REJECTED"],a=["FULFILLED"],n=["PENDING"];function o(e){if("function"!=typeof e)throw new TypeError("resolver must be a function");this.state=n,this.queue=[],this.outcome=void 0,e!==u&&d(this,e)}function h(e,t,r){this.promise=e,"function"==typeof t&&(this.onFulfilled=t,this.callFulfilled=this.otherCallFulfilled),"function"==typeof r&&(this.onRejected=r,this.callRejected=this.otherCallRejected)}function f(t,r,n){i(function(){var e;try{e=r(n)}catch(e){return l.reject(t,e)}e===t?l.reject(t,new TypeError("Cannot resolve promise with itself")):l.resolve(t,e)})}function c(e){var t=e&&e.then;if(e&&("object"==typeof e||"function"==typeof e)&&"function"==typeof t)return function(){t.apply(e,arguments)}}function d(t,e){var r=!1;function n(e){r||(r=!0,l.reject(t,e))}function i(e){r||(r=!0,l.resolve(t,e))}var s=p(function(){e(i,n)});"error"===s.status&&n(s.value)}function p(e,t){var r={};try{r.value=e(t),r.status="success"}catch(e){r.status="error",r.value=e}return r}(t.exports=o).prototype.finally=function(t){if("function"!=typeof t)return this;var r=this.constructor;return this.then(function(e){return r.resolve(t()).then(function(){return e})},function(e){return r.resolve(t()).then(function(){throw e})})},o.prototype.catch=function(e){return this.then(null,e)},o.prototype.then=function(e,t){if("function"!=typeof e&&this.state===a||"function"!=typeof t&&this.state===s)return this;var r=new this.constructor(u);this.state!==n?f(r,this.state===a?e:t,this.outcome):this.queue.push(new h(r,e,t));return r},h.prototype.callFulfilled=function(e){l.resolve(this.promise,e)},h.prototype.otherCallFulfilled=function(e){f(this.promise,this.onFulfilled,e)},h.prototype.callRejected=function(e){l.reject(this.promise,e)},h.prototype.otherCallRejected=function(e){f(this.promise,this.onRejected,e)},l.resolve=function(e,t){var r=p(c,t);if("error"===r.status)return l.reject(e,r.value);var n=r.value;if(n)d(e,n);else{e.state=a,e.outcome=t;for(var i=-1,s=e.queue.length;++i<s;)e.queue[i].callFulfilled(t)}return e},l.reject=function(e,t){e.state=s,e.outcome=t;for(var r=-1,n=e.queue.length;++r<n;)e.queue[r].callRejected(t);return e},o.resolve=function(e){if(e instanceof this)return e;return l.resolve(new this(u),e)},o.reject=function(e){var t=new this(u);return l.reject(t,e)},o.all=function(e){var r=this;if("[object Array]"!==Object.prototype.toString.call(e))return this.reject(new TypeError("must be an array"));var n=e.length,i=!1;if(!n)return this.resolve([]);var s=new Array(n),a=0,t=-1,o=new this(u);for(;++t<n;)h(e[t],t);return o;function h(e,t){r.resolve(e).then(function(e){s[t]=e,++a!==n||i||(i=!0,l.resolve(o,s))},function(e){i||(i=!0,l.reject(o,e))})}},o.race=function(e){var t=this;if("[object Array]"!==Object.prototype.toString.call(e))return this.reject(new TypeError("must be an array"));var r=e.length,n=!1;if(!r)return this.resolve([]);var i=-1,s=new this(u);for(;++i<r;)a=e[i],t.resolve(a).then(function(e){n||(n=!0,l.resolve(s,e))},function(e){n||(n=!0,l.reject(s,e))});var a;return s}},{immediate:36}],38:[function(e,t,r){"use strict";var n={};(0,e("./lib/utils/common").assign)(n,e("./lib/deflate"),e("./lib/inflate"),e("./lib/zlib/constants")),t.exports=n},{"./lib/deflate":39,"./lib/inflate":40,"./lib/utils/common":41,"./lib/zlib/constants":44}],39:[function(e,t,r){"use strict";var a=e("./zlib/deflate"),o=e("./utils/common"),h=e("./utils/strings"),i=e("./zlib/messages"),s=e("./zlib/zstream"),u=Object.prototype.toString,l=0,f=-1,c=0,d=8;function p(e){if(!(this instanceof p))return new p(e);this.options=o.assign({level:f,method:d,chunkSize:16384,windowBits:15,memLevel:8,strategy:c,to:""},e||{});var t=this.options;t.raw&&0<t.windowBits?t.windowBits=-t.windowBits:t.gzip&&0<t.windowBits&&t.windowBits<16&&(t.windowBits+=16),this.err=0,this.msg="",this.ended=!1,this.chunks=[],this.strm=new s,this.strm.avail_out=0;var r=a.deflateInit2(this.strm,t.level,t.method,t.windowBits,t.memLevel,t.strategy);if(r!==l)throw new Error(i[r]);if(t.header&&a.deflateSetHeader(this.strm,t.header),t.dictionary){var n;if(n="string"==typeof t.dictionary?h.string2buf(t.dictionary):"[object ArrayBuffer]"===u.call(t.dictionary)?new Uint8Array(t.dictionary):t.dictionary,(r=a.deflateSetDictionary(this.strm,n))!==l)throw new Error(i[r]);this._dict_set=!0}}function n(e,t){var r=new p(t);if(r.push(e,!0),r.err)throw r.msg||i[r.err];return r.result}p.prototype.push=function(e,t){var r,n,i=this.strm,s=this.options.chunkSize;if(this.ended)return!1;n=t===~~t?t:!0===t?4:0,"string"==typeof e?i.input=h.string2buf(e):"[object ArrayBuffer]"===u.call(e)?i.input=new Uint8Array(e):i.input=e,i.next_in=0,i.avail_in=i.input.length;do{if(0===i.avail_out&&(i.output=new o.Buf8(s),i.next_out=0,i.avail_out=s),1!==(r=a.deflate(i,n))&&r!==l)return this.onEnd(r),!(this.ended=!0);0!==i.avail_out&&(0!==i.avail_in||4!==n&&2!==n)||("string"===this.options.to?this.onData(h.buf2binstring(o.shrinkBuf(i.output,i.next_out))):this.onData(o.shrinkBuf(i.output,i.next_out)))}while((0<i.avail_in||0===i.avail_out)&&1!==r);return 4===n?(r=a.deflateEnd(this.strm),this.onEnd(r),this.ended=!0,r===l):2!==n||(this.onEnd(l),!(i.avail_out=0))},p.prototype.onData=function(e){this.chunks.push(e)},p.prototype.onEnd=function(e){e===l&&("string"===this.options.to?this.result=this.chunks.join(""):this.result=o.flattenChunks(this.chunks)),this.chunks=[],this.err=e,this.msg=this.strm.msg},r.Deflate=p,r.deflate=n,r.deflateRaw=function(e,t){return(t=t||{}).raw=!0,n(e,t)},r.gzip=function(e,t){return(t=t||{}).gzip=!0,n(e,t)}},{"./utils/common":41,"./utils/strings":42,"./zlib/deflate":46,"./zlib/messages":51,"./zlib/zstream":53}],40:[function(e,t,r){"use strict";var c=e("./zlib/inflate"),d=e("./utils/common"),p=e("./utils/strings"),m=e("./zlib/constants"),n=e("./zlib/messages"),i=e("./zlib/zstream"),s=e("./zlib/gzheader"),_=Object.prototype.toString;function a(e){if(!(this instanceof a))return new a(e);this.options=d.assign({chunkSize:16384,windowBits:0,to:""},e||{});var t=this.options;t.raw&&0<=t.windowBits&&t.windowBits<16&&(t.windowBits=-t.windowBits,0===t.windowBits&&(t.windowBits=-15)),!(0<=t.windowBits&&t.windowBits<16)||e&&e.windowBits||(t.windowBits+=32),15<t.windowBits&&t.windowBits<48&&0==(15&t.windowBits)&&(t.windowBits|=15),this.err=0,this.msg="",this.ended=!1,this.chunks=[],this.strm=new i,this.strm.avail_out=0;var r=c.inflateInit2(this.strm,t.windowBits);if(r!==m.Z_OK)throw new Error(n[r]);this.header=new s,c.inflateGetHeader(this.strm,this.header)}function o(e,t){var r=new a(t);if(r.push(e,!0),r.err)throw r.msg||n[r.err];return r.result}a.prototype.push=function(e,t){var r,n,i,s,a,o,h=this.strm,u=this.options.chunkSize,l=this.options.dictionary,f=!1;if(this.ended)return!1;n=t===~~t?t:!0===t?m.Z_FINISH:m.Z_NO_FLUSH,"string"==typeof e?h.input=p.binstring2buf(e):"[object ArrayBuffer]"===_.call(e)?h.input=new Uint8Array(e):h.input=e,h.next_in=0,h.avail_in=h.input.length;do{if(0===h.avail_out&&(h.output=new d.Buf8(u),h.next_out=0,h.avail_out=u),(r=c.inflate(h,m.Z_NO_FLUSH))===m.Z_NEED_DICT&&l&&(o="string"==typeof l?p.string2buf(l):"[object ArrayBuffer]"===_.call(l)?new Uint8Array(l):l,r=c.inflateSetDictionary(this.strm,o)),r===m.Z_BUF_ERROR&&!0===f&&(r=m.Z_OK,f=!1),r!==m.Z_STREAM_END&&r!==m.Z_OK)return this.onEnd(r),!(this.ended=!0);h.next_out&&(0!==h.avail_out&&r!==m.Z_STREAM_END&&(0!==h.avail_in||n!==m.Z_FINISH&&n!==m.Z_SYNC_FLUSH)||("string"===this.options.to?(i=p.utf8border(h.output,h.next_out),s=h.next_out-i,a=p.buf2string(h.output,i),h.next_out=s,h.avail_out=u-s,s&&d.arraySet(h.output,h.output,i,s,0),this.onData(a)):this.onData(d.shrinkBuf(h.output,h.next_out)))),0===h.avail_in&&0===h.avail_out&&(f=!0)}while((0<h.avail_in||0===h.avail_out)&&r!==m.Z_STREAM_END);return r===m.Z_STREAM_END&&(n=m.Z_FINISH),n===m.Z_FINISH?(r=c.inflateEnd(this.strm),this.onEnd(r),this.ended=!0,r===m.Z_OK):n!==m.Z_SYNC_FLUSH||(this.onEnd(m.Z_OK),!(h.avail_out=0))},a.prototype.onData=function(e){this.chunks.push(e)},a.prototype.onEnd=function(e){e===m.Z_OK&&("string"===this.options.to?this.result=this.chunks.join(""):this.result=d.flattenChunks(this.chunks)),this.chunks=[],this.err=e,this.msg=this.strm.msg},r.Inflate=a,r.inflate=o,r.inflateRaw=function(e,t){return(t=t||{}).raw=!0,o(e,t)},r.ungzip=o},{"./utils/common":41,"./utils/strings":42,"./zlib/constants":44,"./zlib/gzheader":47,"./zlib/inflate":49,"./zlib/messages":51,"./zlib/zstream":53}],41:[function(e,t,r){"use strict";var n="undefined"!=typeof Uint8Array&&"undefined"!=typeof Uint16Array&&"undefined"!=typeof Int32Array;r.assign=function(e){for(var t=Array.prototype.slice.call(arguments,1);t.length;){var r=t.shift();if(r){if("object"!=typeof r)throw new TypeError(r+"must be non-object");for(var n in r)r.hasOwnProperty(n)&&(e[n]=r[n])}}return e},r.shrinkBuf=function(e,t){return e.length===t?e:e.subarray?e.subarray(0,t):(e.length=t,e)};var i={arraySet:function(e,t,r,n,i){if(t.subarray&&e.subarray)e.set(t.subarray(r,r+n),i);else for(var s=0;s<n;s++)e[i+s]=t[r+s]},flattenChunks:function(e){var t,r,n,i,s,a;for(t=n=0,r=e.length;t<r;t++)n+=e[t].length;for(a=new Uint8Array(n),t=i=0,r=e.length;t<r;t++)s=e[t],a.set(s,i),i+=s.length;return a}},s={arraySet:function(e,t,r,n,i){for(var s=0;s<n;s++)e[i+s]=t[r+s]},flattenChunks:function(e){return[].concat.apply([],e)}};r.setTyped=function(e){e?(r.Buf8=Uint8Array,r.Buf16=Uint16Array,r.Buf32=Int32Array,r.assign(r,i)):(r.Buf8=Array,r.Buf16=Array,r.Buf32=Array,r.assign(r,s))},r.setTyped(n)},{}],42:[function(e,t,r){"use strict";var h=e("./common"),i=!0,s=!0;try{String.fromCharCode.apply(null,[0])}catch(e){i=!1}try{String.fromCharCode.apply(null,new Uint8Array(1))}catch(e){s=!1}for(var u=new h.Buf8(256),n=0;n<256;n++)u[n]=252<=n?6:248<=n?5:240<=n?4:224<=n?3:192<=n?2:1;function l(e,t){if(t<65537&&(e.subarray&&s||!e.subarray&&i))return String.fromCharCode.apply(null,h.shrinkBuf(e,t));for(var r="",n=0;n<t;n++)r+=String.fromCharCode(e[n]);return r}u[254]=u[254]=1,r.string2buf=function(e){var t,r,n,i,s,a=e.length,o=0;for(i=0;i<a;i++)55296==(64512&(r=e.charCodeAt(i)))&&i+1<a&&56320==(64512&(n=e.charCodeAt(i+1)))&&(r=65536+(r-55296<<10)+(n-56320),i++),o+=r<128?1:r<2048?2:r<65536?3:4;for(t=new h.Buf8(o),i=s=0;s<o;i++)55296==(64512&(r=e.charCodeAt(i)))&&i+1<a&&56320==(64512&(n=e.charCodeAt(i+1)))&&(r=65536+(r-55296<<10)+(n-56320),i++),r<128?t[s++]=r:(r<2048?t[s++]=192|r>>>6:(r<65536?t[s++]=224|r>>>12:(t[s++]=240|r>>>18,t[s++]=128|r>>>12&63),t[s++]=128|r>>>6&63),t[s++]=128|63&r);return t},r.buf2binstring=function(e){return l(e,e.length)},r.binstring2buf=function(e){for(var t=new h.Buf8(e.length),r=0,n=t.length;r<n;r++)t[r]=e.charCodeAt(r);return t},r.buf2string=function(e,t){var r,n,i,s,a=t||e.length,o=new Array(2*a);for(r=n=0;r<a;)if((i=e[r++])<128)o[n++]=i;else if(4<(s=u[i]))o[n++]=65533,r+=s-1;else{for(i&=2===s?31:3===s?15:7;1<s&&r<a;)i=i<<6|63&e[r++],s--;1<s?o[n++]=65533:i<65536?o[n++]=i:(i-=65536,o[n++]=55296|i>>10&1023,o[n++]=56320|1023&i)}return l(o,n)},r.utf8border=function(e,t){var r;for((t=t||e.length)>e.length&&(t=e.length),r=t-1;0<=r&&128==(192&e[r]);)r--;return r<0?t:0===r?t:r+u[e[r]]>t?r:t}},{"./common":41}],43:[function(e,t,r){"use strict";t.exports=function(e,t,r,n){for(var i=65535&e|0,s=e>>>16&65535|0,a=0;0!==r;){for(r-=a=2e3<r?2e3:r;s=s+(i=i+t[n++]|0)|0,--a;);i%=65521,s%=65521}return i|s<<16|0}},{}],44:[function(e,t,r){"use strict";t.exports={Z_NO_FLUSH:0,Z_PARTIAL_FLUSH:1,Z_SYNC_FLUSH:2,Z_FULL_FLUSH:3,Z_FINISH:4,Z_BLOCK:5,Z_TREES:6,Z_OK:0,Z_STREAM_END:1,Z_NEED_DICT:2,Z_ERRNO:-1,Z_STREAM_ERROR:-2,Z_DATA_ERROR:-3,Z_BUF_ERROR:-5,Z_NO_COMPRESSION:0,Z_BEST_SPEED:1,Z_BEST_COMPRESSION:9,Z_DEFAULT_COMPRESSION:-1,Z_FILTERED:1,Z_HUFFMAN_ONLY:2,Z_RLE:3,Z_FIXED:4,Z_DEFAULT_STRATEGY:0,Z_BINARY:0,Z_TEXT:1,Z_UNKNOWN:2,Z_DEFLATED:8}},{}],45:[function(e,t,r){"use strict";var o=function(){for(var e,t=[],r=0;r<256;r++){e=r;for(var n=0;n<8;n++)e=1&e?3988292384^e>>>1:e>>>1;t[r]=e}return t}();t.exports=function(e,t,r,n){var i=o,s=n+r;e^=-1;for(var a=n;a<s;a++)e=e>>>8^i[255&(e^t[a])];return-1^e}},{}],46:[function(e,t,r){"use strict";var h,c=e("../utils/common"),u=e("./trees"),d=e("./adler32"),p=e("./crc32"),n=e("./messages"),l=0,f=4,m=0,_=-2,g=-1,b=4,i=2,v=8,y=9,s=286,a=30,o=19,w=2*s+1,k=15,x=3,S=258,z=S+x+1,C=42,E=113,A=1,I=2,O=3,B=4;function R(e,t){return e.msg=n[t],t}function T(e){return(e<<1)-(4<e?9:0)}function D(e){for(var t=e.length;0<=--t;)e[t]=0}function F(e){var t=e.state,r=t.pending;r>e.avail_out&&(r=e.avail_out),0!==r&&(c.arraySet(e.output,t.pending_buf,t.pending_out,r,e.next_out),e.next_out+=r,t.pending_out+=r,e.total_out+=r,e.avail_out-=r,t.pending-=r,0===t.pending&&(t.pending_out=0))}function N(e,t){u._tr_flush_block(e,0<=e.block_start?e.block_start:-1,e.strstart-e.block_start,t),e.block_start=e.strstart,F(e.strm)}function U(e,t){e.pending_buf[e.pending++]=t}function P(e,t){e.pending_buf[e.pending++]=t>>>8&255,e.pending_buf[e.pending++]=255&t}function L(e,t){var r,n,i=e.max_chain_length,s=e.strstart,a=e.prev_length,o=e.nice_match,h=e.strstart>e.w_size-z?e.strstart-(e.w_size-z):0,u=e.window,l=e.w_mask,f=e.prev,c=e.strstart+S,d=u[s+a-1],p=u[s+a];e.prev_length>=e.good_match&&(i>>=2),o>e.lookahead&&(o=e.lookahead);do{if(u[(r=t)+a]===p&&u[r+a-1]===d&&u[r]===u[s]&&u[++r]===u[s+1]){s+=2,r++;do{}while(u[++s]===u[++r]&&u[++s]===u[++r]&&u[++s]===u[++r]&&u[++s]===u[++r]&&u[++s]===u[++r]&&u[++s]===u[++r]&&u[++s]===u[++r]&&u[++s]===u[++r]&&s<c);if(n=S-(c-s),s=c-S,a<n){if(e.match_start=t,o<=(a=n))break;d=u[s+a-1],p=u[s+a]}}}while((t=f[t&l])>h&&0!=--i);return a<=e.lookahead?a:e.lookahead}function j(e){var t,r,n,i,s,a,o,h,u,l,f=e.w_size;do{if(i=e.window_size-e.lookahead-e.strstart,e.strstart>=f+(f-z)){for(c.arraySet(e.window,e.window,f,f,0),e.match_start-=f,e.strstart-=f,e.block_start-=f,t=r=e.hash_size;n=e.head[--t],e.head[t]=f<=n?n-f:0,--r;);for(t=r=f;n=e.prev[--t],e.prev[t]=f<=n?n-f:0,--r;);i+=f}if(0===e.strm.avail_in)break;if(a=e.strm,o=e.window,h=e.strstart+e.lookahead,u=i,l=void 0,l=a.avail_in,u<l&&(l=u),r=0===l?0:(a.avail_in-=l,c.arraySet(o,a.input,a.next_in,l,h),1===a.state.wrap?a.adler=d(a.adler,o,l,h):2===a.state.wrap&&(a.adler=p(a.adler,o,l,h)),a.next_in+=l,a.total_in+=l,l),e.lookahead+=r,e.lookahead+e.insert>=x)for(s=e.strstart-e.insert,e.ins_h=e.window[s],e.ins_h=(e.ins_h<<e.hash_shift^e.window[s+1])&e.hash_mask;e.insert&&(e.ins_h=(e.ins_h<<e.hash_shift^e.window[s+x-1])&e.hash_mask,e.prev[s&e.w_mask]=e.head[e.ins_h],e.head[e.ins_h]=s,s++,e.insert--,!(e.lookahead+e.insert<x)););}while(e.lookahead<z&&0!==e.strm.avail_in)}function Z(e,t){for(var r,n;;){if(e.lookahead<z){if(j(e),e.lookahead<z&&t===l)return A;if(0===e.lookahead)break}if(r=0,e.lookahead>=x&&(e.ins_h=(e.ins_h<<e.hash_shift^e.window[e.strstart+x-1])&e.hash_mask,r=e.prev[e.strstart&e.w_mask]=e.head[e.ins_h],e.head[e.ins_h]=e.strstart),0!==r&&e.strstart-r<=e.w_size-z&&(e.match_length=L(e,r)),e.match_length>=x)if(n=u._tr_tally(e,e.strstart-e.match_start,e.match_length-x),e.lookahead-=e.match_length,e.match_length<=e.max_lazy_match&&e.lookahead>=x){for(e.match_length--;e.strstart++,e.ins_h=(e.ins_h<<e.hash_shift^e.window[e.strstart+x-1])&e.hash_mask,r=e.prev[e.strstart&e.w_mask]=e.head[e.ins_h],e.head[e.ins_h]=e.strstart,0!=--e.match_length;);e.strstart++}else e.strstart+=e.match_length,e.match_length=0,e.ins_h=e.window[e.strstart],e.ins_h=(e.ins_h<<e.hash_shift^e.window[e.strstart+1])&e.hash_mask;else n=u._tr_tally(e,0,e.window[e.strstart]),e.lookahead--,e.strstart++;if(n&&(N(e,!1),0===e.strm.avail_out))return A}return e.insert=e.strstart<x-1?e.strstart:x-1,t===f?(N(e,!0),0===e.strm.avail_out?O:B):e.last_lit&&(N(e,!1),0===e.strm.avail_out)?A:I}function W(e,t){for(var r,n,i;;){if(e.lookahead<z){if(j(e),e.lookahead<z&&t===l)return A;if(0===e.lookahead)break}if(r=0,e.lookahead>=x&&(e.ins_h=(e.ins_h<<e.hash_shift^e.window[e.strstart+x-1])&e.hash_mask,r=e.prev[e.strstart&e.w_mask]=e.head[e.ins_h],e.head[e.ins_h]=e.strstart),e.prev_length=e.match_length,e.prev_match=e.match_start,e.match_length=x-1,0!==r&&e.prev_length<e.max_lazy_match&&e.strstart-r<=e.w_size-z&&(e.match_length=L(e,r),e.match_length<=5&&(1===e.strategy||e.match_length===x&&4096<e.strstart-e.match_start)&&(e.match_length=x-1)),e.prev_length>=x&&e.match_length<=e.prev_length){for(i=e.strstart+e.lookahead-x,n=u._tr_tally(e,e.strstart-1-e.prev_match,e.prev_length-x),e.lookahead-=e.prev_length-1,e.prev_length-=2;++e.strstart<=i&&(e.ins_h=(e.ins_h<<e.hash_shift^e.window[e.strstart+x-1])&e.hash_mask,r=e.prev[e.strstart&e.w_mask]=e.head[e.ins_h],e.head[e.ins_h]=e.strstart),0!=--e.prev_length;);if(e.match_available=0,e.match_length=x-1,e.strstart++,n&&(N(e,!1),0===e.strm.avail_out))return A}else if(e.match_available){if((n=u._tr_tally(e,0,e.window[e.strstart-1]))&&N(e,!1),e.strstart++,e.lookahead--,0===e.strm.avail_out)return A}else e.match_available=1,e.strstart++,e.lookahead--}return e.match_available&&(n=u._tr_tally(e,0,e.window[e.strstart-1]),e.match_available=0),e.insert=e.strstart<x-1?e.strstart:x-1,t===f?(N(e,!0),0===e.strm.avail_out?O:B):e.last_lit&&(N(e,!1),0===e.strm.avail_out)?A:I}function M(e,t,r,n,i){this.good_length=e,this.max_lazy=t,this.nice_length=r,this.max_chain=n,this.func=i}function H(){this.strm=null,this.status=0,this.pending_buf=null,this.pending_buf_size=0,this.pending_out=0,this.pending=0,this.wrap=0,this.gzhead=null,this.gzindex=0,this.method=v,this.last_flush=-1,this.w_size=0,this.w_bits=0,this.w_mask=0,this.window=null,this.window_size=0,this.prev=null,this.head=null,this.ins_h=0,this.hash_size=0,this.hash_bits=0,this.hash_mask=0,this.hash_shift=0,this.block_start=0,this.match_length=0,this.prev_match=0,this.match_available=0,this.strstart=0,this.match_start=0,this.lookahead=0,this.prev_length=0,this.max_chain_length=0,this.max_lazy_match=0,this.level=0,this.strategy=0,this.good_match=0,this.nice_match=0,this.dyn_ltree=new c.Buf16(2*w),this.dyn_dtree=new c.Buf16(2*(2*a+1)),this.bl_tree=new c.Buf16(2*(2*o+1)),D(this.dyn_ltree),D(this.dyn_dtree),D(this.bl_tree),this.l_desc=null,this.d_desc=null,this.bl_desc=null,this.bl_count=new c.Buf16(k+1),this.heap=new c.Buf16(2*s+1),D(this.heap),this.heap_len=0,this.heap_max=0,this.depth=new c.Buf16(2*s+1),D(this.depth),this.l_buf=0,this.lit_bufsize=0,this.last_lit=0,this.d_buf=0,this.opt_len=0,this.static_len=0,this.matches=0,this.insert=0,this.bi_buf=0,this.bi_valid=0}function G(e){var t;return e&&e.state?(e.total_in=e.total_out=0,e.data_type=i,(t=e.state).pending=0,t.pending_out=0,t.wrap<0&&(t.wrap=-t.wrap),t.status=t.wrap?C:E,e.adler=2===t.wrap?0:1,t.last_flush=l,u._tr_init(t),m):R(e,_)}function K(e){var t=G(e);return t===m&&function(e){e.window_size=2*e.w_size,D(e.head),e.max_lazy_match=h[e.level].max_lazy,e.good_match=h[e.level].good_length,e.nice_match=h[e.level].nice_length,e.max_chain_length=h[e.level].max_chain,e.strstart=0,e.block_start=0,e.lookahead=0,e.insert=0,e.match_length=e.prev_length=x-1,e.match_available=0,e.ins_h=0}(e.state),t}function Y(e,t,r,n,i,s){if(!e)return _;var a=1;if(t===g&&(t=6),n<0?(a=0,n=-n):15<n&&(a=2,n-=16),i<1||y<i||r!==v||n<8||15<n||t<0||9<t||s<0||b<s)return R(e,_);8===n&&(n=9);var o=new H;return(e.state=o).strm=e,o.wrap=a,o.gzhead=null,o.w_bits=n,o.w_size=1<<o.w_bits,o.w_mask=o.w_size-1,o.hash_bits=i+7,o.hash_size=1<<o.hash_bits,o.hash_mask=o.hash_size-1,o.hash_shift=~~((o.hash_bits+x-1)/x),o.window=new c.Buf8(2*o.w_size),o.head=new c.Buf16(o.hash_size),o.prev=new c.Buf16(o.w_size),o.lit_bufsize=1<<i+6,o.pending_buf_size=4*o.lit_bufsize,o.pending_buf=new c.Buf8(o.pending_buf_size),o.d_buf=1*o.lit_bufsize,o.l_buf=3*o.lit_bufsize,o.level=t,o.strategy=s,o.method=r,K(e)}h=[new M(0,0,0,0,function(e,t){var r=65535;for(r>e.pending_buf_size-5&&(r=e.pending_buf_size-5);;){if(e.lookahead<=1){if(j(e),0===e.lookahead&&t===l)return A;if(0===e.lookahead)break}e.strstart+=e.lookahead,e.lookahead=0;var n=e.block_start+r;if((0===e.strstart||e.strstart>=n)&&(e.lookahead=e.strstart-n,e.strstart=n,N(e,!1),0===e.strm.avail_out))return A;if(e.strstart-e.block_start>=e.w_size-z&&(N(e,!1),0===e.strm.avail_out))return A}return e.insert=0,t===f?(N(e,!0),0===e.strm.avail_out?O:B):(e.strstart>e.block_start&&(N(e,!1),e.strm.avail_out),A)}),new M(4,4,8,4,Z),new M(4,5,16,8,Z),new M(4,6,32,32,Z),new M(4,4,16,16,W),new M(8,16,32,32,W),new M(8,16,128,128,W),new M(8,32,128,256,W),new M(32,128,258,1024,W),new M(32,258,258,4096,W)],r.deflateInit=function(e,t){return Y(e,t,v,15,8,0)},r.deflateInit2=Y,r.deflateReset=K,r.deflateResetKeep=G,r.deflateSetHeader=function(e,t){return e&&e.state?2!==e.state.wrap?_:(e.state.gzhead=t,m):_},r.deflate=function(e,t){var r,n,i,s;if(!e||!e.state||5<t||t<0)return e?R(e,_):_;if(n=e.state,!e.output||!e.input&&0!==e.avail_in||666===n.status&&t!==f)return R(e,0===e.avail_out?-5:_);if(n.strm=e,r=n.last_flush,n.last_flush=t,n.status===C)if(2===n.wrap)e.adler=0,U(n,31),U(n,139),U(n,8),n.gzhead?(U(n,(n.gzhead.text?1:0)+(n.gzhead.hcrc?2:0)+(n.gzhead.extra?4:0)+(n.gzhead.name?8:0)+(n.gzhead.comment?16:0)),U(n,255&n.gzhead.time),U(n,n.gzhead.time>>8&255),U(n,n.gzhead.time>>16&255),U(n,n.gzhead.time>>24&255),U(n,9===n.level?2:2<=n.strategy||n.level<2?4:0),U(n,255&n.gzhead.os),n.gzhead.extra&&n.gzhead.extra.length&&(U(n,255&n.gzhead.extra.length),U(n,n.gzhead.extra.length>>8&255)),n.gzhead.hcrc&&(e.adler=p(e.adler,n.pending_buf,n.pending,0)),n.gzindex=0,n.status=69):(U(n,0),U(n,0),U(n,0),U(n,0),U(n,0),U(n,9===n.level?2:2<=n.strategy||n.level<2?4:0),U(n,3),n.status=E);else{var a=v+(n.w_bits-8<<4)<<8;a|=(2<=n.strategy||n.level<2?0:n.level<6?1:6===n.level?2:3)<<6,0!==n.strstart&&(a|=32),a+=31-a%31,n.status=E,P(n,a),0!==n.strstart&&(P(n,e.adler>>>16),P(n,65535&e.adler)),e.adler=1}if(69===n.status)if(n.gzhead.extra){for(i=n.pending;n.gzindex<(65535&n.gzhead.extra.length)&&(n.pending!==n.pending_buf_size||(n.gzhead.hcrc&&n.pending>i&&(e.adler=p(e.adler,n.pending_buf,n.pending-i,i)),F(e),i=n.pending,n.pending!==n.pending_buf_size));)U(n,255&n.gzhead.extra[n.gzindex]),n.gzindex++;n.gzhead.hcrc&&n.pending>i&&(e.adler=p(e.adler,n.pending_buf,n.pending-i,i)),n.gzindex===n.gzhead.extra.length&&(n.gzindex=0,n.status=73)}else n.status=73;if(73===n.status)if(n.gzhead.name){i=n.pending;do{if(n.pending===n.pending_buf_size&&(n.gzhead.hcrc&&n.pending>i&&(e.adler=p(e.adler,n.pending_buf,n.pending-i,i)),F(e),i=n.pending,n.pending===n.pending_buf_size)){s=1;break}s=n.gzindex<n.gzhead.name.length?255&n.gzhead.name.charCodeAt(n.gzindex++):0,U(n,s)}while(0!==s);n.gzhead.hcrc&&n.pending>i&&(e.adler=p(e.adler,n.pending_buf,n.pending-i,i)),0===s&&(n.gzindex=0,n.status=91)}else n.status=91;if(91===n.status)if(n.gzhead.comment){i=n.pending;do{if(n.pending===n.pending_buf_size&&(n.gzhead.hcrc&&n.pending>i&&(e.adler=p(e.adler,n.pending_buf,n.pending-i,i)),F(e),i=n.pending,n.pending===n.pending_buf_size)){s=1;break}s=n.gzindex<n.gzhead.comment.length?255&n.gzhead.comment.charCodeAt(n.gzindex++):0,U(n,s)}while(0!==s);n.gzhead.hcrc&&n.pending>i&&(e.adler=p(e.adler,n.pending_buf,n.pending-i,i)),0===s&&(n.status=103)}else n.status=103;if(103===n.status&&(n.gzhead.hcrc?(n.pending+2>n.pending_buf_size&&F(e),n.pending+2<=n.pending_buf_size&&(U(n,255&e.adler),U(n,e.adler>>8&255),e.adler=0,n.status=E)):n.status=E),0!==n.pending){if(F(e),0===e.avail_out)return n.last_flush=-1,m}else if(0===e.avail_in&&T(t)<=T(r)&&t!==f)return R(e,-5);if(666===n.status&&0!==e.avail_in)return R(e,-5);if(0!==e.avail_in||0!==n.lookahead||t!==l&&666!==n.status){var o=2===n.strategy?function(e,t){for(var r;;){if(0===e.lookahead&&(j(e),0===e.lookahead)){if(t===l)return A;break}if(e.match_length=0,r=u._tr_tally(e,0,e.window[e.strstart]),e.lookahead--,e.strstart++,r&&(N(e,!1),0===e.strm.avail_out))return A}return e.insert=0,t===f?(N(e,!0),0===e.strm.avail_out?O:B):e.last_lit&&(N(e,!1),0===e.strm.avail_out)?A:I}(n,t):3===n.strategy?function(e,t){for(var r,n,i,s,a=e.window;;){if(e.lookahead<=S){if(j(e),e.lookahead<=S&&t===l)return A;if(0===e.lookahead)break}if(e.match_length=0,e.lookahead>=x&&0<e.strstart&&(n=a[i=e.strstart-1])===a[++i]&&n===a[++i]&&n===a[++i]){s=e.strstart+S;do{}while(n===a[++i]&&n===a[++i]&&n===a[++i]&&n===a[++i]&&n===a[++i]&&n===a[++i]&&n===a[++i]&&n===a[++i]&&i<s);e.match_length=S-(s-i),e.match_length>e.lookahead&&(e.match_length=e.lookahead)}if(e.match_length>=x?(r=u._tr_tally(e,1,e.match_length-x),e.lookahead-=e.match_length,e.strstart+=e.match_length,e.match_length=0):(r=u._tr_tally(e,0,e.window[e.strstart]),e.lookahead--,e.strstart++),r&&(N(e,!1),0===e.strm.avail_out))return A}return e.insert=0,t===f?(N(e,!0),0===e.strm.avail_out?O:B):e.last_lit&&(N(e,!1),0===e.strm.avail_out)?A:I}(n,t):h[n.level].func(n,t);if(o!==O&&o!==B||(n.status=666),o===A||o===O)return 0===e.avail_out&&(n.last_flush=-1),m;if(o===I&&(1===t?u._tr_align(n):5!==t&&(u._tr_stored_block(n,0,0,!1),3===t&&(D(n.head),0===n.lookahead&&(n.strstart=0,n.block_start=0,n.insert=0))),F(e),0===e.avail_out))return n.last_flush=-1,m}return t!==f?m:n.wrap<=0?1:(2===n.wrap?(U(n,255&e.adler),U(n,e.adler>>8&255),U(n,e.adler>>16&255),U(n,e.adler>>24&255),U(n,255&e.total_in),U(n,e.total_in>>8&255),U(n,e.total_in>>16&255),U(n,e.total_in>>24&255)):(P(n,e.adler>>>16),P(n,65535&e.adler)),F(e),0<n.wrap&&(n.wrap=-n.wrap),0!==n.pending?m:1)},r.deflateEnd=function(e){var t;return e&&e.state?(t=e.state.status)!==C&&69!==t&&73!==t&&91!==t&&103!==t&&t!==E&&666!==t?R(e,_):(e.state=null,t===E?R(e,-3):m):_},r.deflateSetDictionary=function(e,t){var r,n,i,s,a,o,h,u,l=t.length;if(!e||!e.state)return _;if(2===(s=(r=e.state).wrap)||1===s&&r.status!==C||r.lookahead)return _;for(1===s&&(e.adler=d(e.adler,t,l,0)),r.wrap=0,l>=r.w_size&&(0===s&&(D(r.head),r.strstart=0,r.block_start=0,r.insert=0),u=new c.Buf8(r.w_size),c.arraySet(u,t,l-r.w_size,r.w_size,0),t=u,l=r.w_size),a=e.avail_in,o=e.next_in,h=e.input,e.avail_in=l,e.next_in=0,e.input=t,j(r);r.lookahead>=x;){for(n=r.strstart,i=r.lookahead-(x-1);r.ins_h=(r.ins_h<<r.hash_shift^r.window[n+x-1])&r.hash_mask,r.prev[n&r.w_mask]=r.head[r.ins_h],r.head[r.ins_h]=n,n++,--i;);r.strstart=n,r.lookahead=x-1,j(r)}return r.strstart+=r.lookahead,r.block_start=r.strstart,r.insert=r.lookahead,r.lookahead=0,r.match_length=r.prev_length=x-1,r.match_available=0,e.next_in=o,e.input=h,e.avail_in=a,r.wrap=s,m},r.deflateInfo="pako deflate (from Nodeca project)"},{"../utils/common":41,"./adler32":43,"./crc32":45,"./messages":51,"./trees":52}],47:[function(e,t,r){"use strict";t.exports=function(){this.text=0,this.time=0,this.xflags=0,this.os=0,this.extra=null,this.extra_len=0,this.name="",this.comment="",this.hcrc=0,this.done=!1}},{}],48:[function(e,t,r){"use strict";t.exports=function(e,t){var r,n,i,s,a,o,h,u,l,f,c,d,p,m,_,g,b,v,y,w,k,x,S,z,C;r=e.state,n=e.next_in,z=e.input,i=n+(e.avail_in-5),s=e.next_out,C=e.output,a=s-(t-e.avail_out),o=s+(e.avail_out-257),h=r.dmax,u=r.wsize,l=r.whave,f=r.wnext,c=r.window,d=r.hold,p=r.bits,m=r.lencode,_=r.distcode,g=(1<<r.lenbits)-1,b=(1<<r.distbits)-1;e:do{p<15&&(d+=z[n++]<<p,p+=8,d+=z[n++]<<p,p+=8),v=m[d&g];t:for(;;){if(d>>>=y=v>>>24,p-=y,0===(y=v>>>16&255))C[s++]=65535&v;else{if(!(16&y)){if(0==(64&y)){v=m[(65535&v)+(d&(1<<y)-1)];continue t}if(32&y){r.mode=12;break e}e.msg="invalid literal/length code",r.mode=30;break e}w=65535&v,(y&=15)&&(p<y&&(d+=z[n++]<<p,p+=8),w+=d&(1<<y)-1,d>>>=y,p-=y),p<15&&(d+=z[n++]<<p,p+=8,d+=z[n++]<<p,p+=8),v=_[d&b];r:for(;;){if(d>>>=y=v>>>24,p-=y,!(16&(y=v>>>16&255))){if(0==(64&y)){v=_[(65535&v)+(d&(1<<y)-1)];continue r}e.msg="invalid distance code",r.mode=30;break e}if(k=65535&v,p<(y&=15)&&(d+=z[n++]<<p,(p+=8)<y&&(d+=z[n++]<<p,p+=8)),h<(k+=d&(1<<y)-1)){e.msg="invalid distance too far back",r.mode=30;break e}if(d>>>=y,p-=y,(y=s-a)<k){if(l<(y=k-y)&&r.sane){e.msg="invalid distance too far back",r.mode=30;break e}if(S=c,(x=0)===f){if(x+=u-y,y<w){for(w-=y;C[s++]=c[x++],--y;);x=s-k,S=C}}else if(f<y){if(x+=u+f-y,(y-=f)<w){for(w-=y;C[s++]=c[x++],--y;);if(x=0,f<w){for(w-=y=f;C[s++]=c[x++],--y;);x=s-k,S=C}}}else if(x+=f-y,y<w){for(w-=y;C[s++]=c[x++],--y;);x=s-k,S=C}for(;2<w;)C[s++]=S[x++],C[s++]=S[x++],C[s++]=S[x++],w-=3;w&&(C[s++]=S[x++],1<w&&(C[s++]=S[x++]))}else{for(x=s-k;C[s++]=C[x++],C[s++]=C[x++],C[s++]=C[x++],2<(w-=3););w&&(C[s++]=C[x++],1<w&&(C[s++]=C[x++]))}break}}break}}while(n<i&&s<o);n-=w=p>>3,d&=(1<<(p-=w<<3))-1,e.next_in=n,e.next_out=s,e.avail_in=n<i?i-n+5:5-(n-i),e.avail_out=s<o?o-s+257:257-(s-o),r.hold=d,r.bits=p}},{}],49:[function(e,t,r){"use strict";var I=e("../utils/common"),O=e("./adler32"),B=e("./crc32"),R=e("./inffast"),T=e("./inftrees"),D=1,F=2,N=0,U=-2,P=1,n=852,i=592;function L(e){return(e>>>24&255)+(e>>>8&65280)+((65280&e)<<8)+((255&e)<<24)}function s(){this.mode=0,this.last=!1,this.wrap=0,this.havedict=!1,this.flags=0,this.dmax=0,this.check=0,this.total=0,this.head=null,this.wbits=0,this.wsize=0,this.whave=0,this.wnext=0,this.window=null,this.hold=0,this.bits=0,this.length=0,this.offset=0,this.extra=0,this.lencode=null,this.distcode=null,this.lenbits=0,this.distbits=0,this.ncode=0,this.nlen=0,this.ndist=0,this.have=0,this.next=null,this.lens=new I.Buf16(320),this.work=new I.Buf16(288),this.lendyn=null,this.distdyn=null,this.sane=0,this.back=0,this.was=0}function a(e){var t;return e&&e.state?(t=e.state,e.total_in=e.total_out=t.total=0,e.msg="",t.wrap&&(e.adler=1&t.wrap),t.mode=P,t.last=0,t.havedict=0,t.dmax=32768,t.head=null,t.hold=0,t.bits=0,t.lencode=t.lendyn=new I.Buf32(n),t.distcode=t.distdyn=new I.Buf32(i),t.sane=1,t.back=-1,N):U}function o(e){var t;return e&&e.state?((t=e.state).wsize=0,t.whave=0,t.wnext=0,a(e)):U}function h(e,t){var r,n;return e&&e.state?(n=e.state,t<0?(r=0,t=-t):(r=1+(t>>4),t<48&&(t&=15)),t&&(t<8||15<t)?U:(null!==n.window&&n.wbits!==t&&(n.window=null),n.wrap=r,n.wbits=t,o(e))):U}function u(e,t){var r,n;return e?(n=new s,(e.state=n).window=null,(r=h(e,t))!==N&&(e.state=null),r):U}var l,f,c=!0;function j(e){if(c){var t;for(l=new I.Buf32(512),f=new I.Buf32(32),t=0;t<144;)e.lens[t++]=8;for(;t<256;)e.lens[t++]=9;for(;t<280;)e.lens[t++]=7;for(;t<288;)e.lens[t++]=8;for(T(D,e.lens,0,288,l,0,e.work,{bits:9}),t=0;t<32;)e.lens[t++]=5;T(F,e.lens,0,32,f,0,e.work,{bits:5}),c=!1}e.lencode=l,e.lenbits=9,e.distcode=f,e.distbits=5}function Z(e,t,r,n){var i,s=e.state;return null===s.window&&(s.wsize=1<<s.wbits,s.wnext=0,s.whave=0,s.window=new I.Buf8(s.wsize)),n>=s.wsize?(I.arraySet(s.window,t,r-s.wsize,s.wsize,0),s.wnext=0,s.whave=s.wsize):(n<(i=s.wsize-s.wnext)&&(i=n),I.arraySet(s.window,t,r-n,i,s.wnext),(n-=i)?(I.arraySet(s.window,t,r-n,n,0),s.wnext=n,s.whave=s.wsize):(s.wnext+=i,s.wnext===s.wsize&&(s.wnext=0),s.whave<s.wsize&&(s.whave+=i))),0}r.inflateReset=o,r.inflateReset2=h,r.inflateResetKeep=a,r.inflateInit=function(e){return u(e,15)},r.inflateInit2=u,r.inflate=function(e,t){var r,n,i,s,a,o,h,u,l,f,c,d,p,m,_,g,b,v,y,w,k,x,S,z,C=0,E=new I.Buf8(4),A=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];if(!e||!e.state||!e.output||!e.input&&0!==e.avail_in)return U;12===(r=e.state).mode&&(r.mode=13),a=e.next_out,i=e.output,h=e.avail_out,s=e.next_in,n=e.input,o=e.avail_in,u=r.hold,l=r.bits,f=o,c=h,x=N;e:for(;;)switch(r.mode){case P:if(0===r.wrap){r.mode=13;break}for(;l<16;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(2&r.wrap&&35615===u){E[r.check=0]=255&u,E[1]=u>>>8&255,r.check=B(r.check,E,2,0),l=u=0,r.mode=2;break}if(r.flags=0,r.head&&(r.head.done=!1),!(1&r.wrap)||(((255&u)<<8)+(u>>8))%31){e.msg="incorrect header check",r.mode=30;break}if(8!=(15&u)){e.msg="unknown compression method",r.mode=30;break}if(l-=4,k=8+(15&(u>>>=4)),0===r.wbits)r.wbits=k;else if(k>r.wbits){e.msg="invalid window size",r.mode=30;break}r.dmax=1<<k,e.adler=r.check=1,r.mode=512&u?10:12,l=u=0;break;case 2:for(;l<16;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(r.flags=u,8!=(255&r.flags)){e.msg="unknown compression method",r.mode=30;break}if(57344&r.flags){e.msg="unknown header flags set",r.mode=30;break}r.head&&(r.head.text=u>>8&1),512&r.flags&&(E[0]=255&u,E[1]=u>>>8&255,r.check=B(r.check,E,2,0)),l=u=0,r.mode=3;case 3:for(;l<32;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}r.head&&(r.head.time=u),512&r.flags&&(E[0]=255&u,E[1]=u>>>8&255,E[2]=u>>>16&255,E[3]=u>>>24&255,r.check=B(r.check,E,4,0)),l=u=0,r.mode=4;case 4:for(;l<16;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}r.head&&(r.head.xflags=255&u,r.head.os=u>>8),512&r.flags&&(E[0]=255&u,E[1]=u>>>8&255,r.check=B(r.check,E,2,0)),l=u=0,r.mode=5;case 5:if(1024&r.flags){for(;l<16;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}r.length=u,r.head&&(r.head.extra_len=u),512&r.flags&&(E[0]=255&u,E[1]=u>>>8&255,r.check=B(r.check,E,2,0)),l=u=0}else r.head&&(r.head.extra=null);r.mode=6;case 6:if(1024&r.flags&&(o<(d=r.length)&&(d=o),d&&(r.head&&(k=r.head.extra_len-r.length,r.head.extra||(r.head.extra=new Array(r.head.extra_len)),I.arraySet(r.head.extra,n,s,d,k)),512&r.flags&&(r.check=B(r.check,n,d,s)),o-=d,s+=d,r.length-=d),r.length))break e;r.length=0,r.mode=7;case 7:if(2048&r.flags){if(0===o)break e;for(d=0;k=n[s+d++],r.head&&k&&r.length<65536&&(r.head.name+=String.fromCharCode(k)),k&&d<o;);if(512&r.flags&&(r.check=B(r.check,n,d,s)),o-=d,s+=d,k)break e}else r.head&&(r.head.name=null);r.length=0,r.mode=8;case 8:if(4096&r.flags){if(0===o)break e;for(d=0;k=n[s+d++],r.head&&k&&r.length<65536&&(r.head.comment+=String.fromCharCode(k)),k&&d<o;);if(512&r.flags&&(r.check=B(r.check,n,d,s)),o-=d,s+=d,k)break e}else r.head&&(r.head.comment=null);r.mode=9;case 9:if(512&r.flags){for(;l<16;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(u!==(65535&r.check)){e.msg="header crc mismatch",r.mode=30;break}l=u=0}r.head&&(r.head.hcrc=r.flags>>9&1,r.head.done=!0),e.adler=r.check=0,r.mode=12;break;case 10:for(;l<32;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}e.adler=r.check=L(u),l=u=0,r.mode=11;case 11:if(0===r.havedict)return e.next_out=a,e.avail_out=h,e.next_in=s,e.avail_in=o,r.hold=u,r.bits=l,2;e.adler=r.check=1,r.mode=12;case 12:if(5===t||6===t)break e;case 13:if(r.last){u>>>=7&l,l-=7&l,r.mode=27;break}for(;l<3;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}switch(r.last=1&u,l-=1,3&(u>>>=1)){case 0:r.mode=14;break;case 1:if(j(r),r.mode=20,6!==t)break;u>>>=2,l-=2;break e;case 2:r.mode=17;break;case 3:e.msg="invalid block type",r.mode=30}u>>>=2,l-=2;break;case 14:for(u>>>=7&l,l-=7&l;l<32;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if((65535&u)!=(u>>>16^65535)){e.msg="invalid stored block lengths",r.mode=30;break}if(r.length=65535&u,l=u=0,r.mode=15,6===t)break e;case 15:r.mode=16;case 16:if(d=r.length){if(o<d&&(d=o),h<d&&(d=h),0===d)break e;I.arraySet(i,n,s,d,a),o-=d,s+=d,h-=d,a+=d,r.length-=d;break}r.mode=12;break;case 17:for(;l<14;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(r.nlen=257+(31&u),u>>>=5,l-=5,r.ndist=1+(31&u),u>>>=5,l-=5,r.ncode=4+(15&u),u>>>=4,l-=4,286<r.nlen||30<r.ndist){e.msg="too many length or distance symbols",r.mode=30;break}r.have=0,r.mode=18;case 18:for(;r.have<r.ncode;){for(;l<3;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}r.lens[A[r.have++]]=7&u,u>>>=3,l-=3}for(;r.have<19;)r.lens[A[r.have++]]=0;if(r.lencode=r.lendyn,r.lenbits=7,S={bits:r.lenbits},x=T(0,r.lens,0,19,r.lencode,0,r.work,S),r.lenbits=S.bits,x){e.msg="invalid code lengths set",r.mode=30;break}r.have=0,r.mode=19;case 19:for(;r.have<r.nlen+r.ndist;){for(;g=(C=r.lencode[u&(1<<r.lenbits)-1])>>>16&255,b=65535&C,!((_=C>>>24)<=l);){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(b<16)u>>>=_,l-=_,r.lens[r.have++]=b;else{if(16===b){for(z=_+2;l<z;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(u>>>=_,l-=_,0===r.have){e.msg="invalid bit length repeat",r.mode=30;break}k=r.lens[r.have-1],d=3+(3&u),u>>>=2,l-=2}else if(17===b){for(z=_+3;l<z;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}l-=_,k=0,d=3+(7&(u>>>=_)),u>>>=3,l-=3}else{for(z=_+7;l<z;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}l-=_,k=0,d=11+(127&(u>>>=_)),u>>>=7,l-=7}if(r.have+d>r.nlen+r.ndist){e.msg="invalid bit length repeat",r.mode=30;break}for(;d--;)r.lens[r.have++]=k}}if(30===r.mode)break;if(0===r.lens[256]){e.msg="invalid code -- missing end-of-block",r.mode=30;break}if(r.lenbits=9,S={bits:r.lenbits},x=T(D,r.lens,0,r.nlen,r.lencode,0,r.work,S),r.lenbits=S.bits,x){e.msg="invalid literal/lengths set",r.mode=30;break}if(r.distbits=6,r.distcode=r.distdyn,S={bits:r.distbits},x=T(F,r.lens,r.nlen,r.ndist,r.distcode,0,r.work,S),r.distbits=S.bits,x){e.msg="invalid distances set",r.mode=30;break}if(r.mode=20,6===t)break e;case 20:r.mode=21;case 21:if(6<=o&&258<=h){e.next_out=a,e.avail_out=h,e.next_in=s,e.avail_in=o,r.hold=u,r.bits=l,R(e,c),a=e.next_out,i=e.output,h=e.avail_out,s=e.next_in,n=e.input,o=e.avail_in,u=r.hold,l=r.bits,12===r.mode&&(r.back=-1);break}for(r.back=0;g=(C=r.lencode[u&(1<<r.lenbits)-1])>>>16&255,b=65535&C,!((_=C>>>24)<=l);){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(g&&0==(240&g)){for(v=_,y=g,w=b;g=(C=r.lencode[w+((u&(1<<v+y)-1)>>v)])>>>16&255,b=65535&C,!(v+(_=C>>>24)<=l);){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}u>>>=v,l-=v,r.back+=v}if(u>>>=_,l-=_,r.back+=_,r.length=b,0===g){r.mode=26;break}if(32&g){r.back=-1,r.mode=12;break}if(64&g){e.msg="invalid literal/length code",r.mode=30;break}r.extra=15&g,r.mode=22;case 22:if(r.extra){for(z=r.extra;l<z;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}r.length+=u&(1<<r.extra)-1,u>>>=r.extra,l-=r.extra,r.back+=r.extra}r.was=r.length,r.mode=23;case 23:for(;g=(C=r.distcode[u&(1<<r.distbits)-1])>>>16&255,b=65535&C,!((_=C>>>24)<=l);){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(0==(240&g)){for(v=_,y=g,w=b;g=(C=r.distcode[w+((u&(1<<v+y)-1)>>v)])>>>16&255,b=65535&C,!(v+(_=C>>>24)<=l);){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}u>>>=v,l-=v,r.back+=v}if(u>>>=_,l-=_,r.back+=_,64&g){e.msg="invalid distance code",r.mode=30;break}r.offset=b,r.extra=15&g,r.mode=24;case 24:if(r.extra){for(z=r.extra;l<z;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}r.offset+=u&(1<<r.extra)-1,u>>>=r.extra,l-=r.extra,r.back+=r.extra}if(r.offset>r.dmax){e.msg="invalid distance too far back",r.mode=30;break}r.mode=25;case 25:if(0===h)break e;if(d=c-h,r.offset>d){if((d=r.offset-d)>r.whave&&r.sane){e.msg="invalid distance too far back",r.mode=30;break}p=d>r.wnext?(d-=r.wnext,r.wsize-d):r.wnext-d,d>r.length&&(d=r.length),m=r.window}else m=i,p=a-r.offset,d=r.length;for(h<d&&(d=h),h-=d,r.length-=d;i[a++]=m[p++],--d;);0===r.length&&(r.mode=21);break;case 26:if(0===h)break e;i[a++]=r.length,h--,r.mode=21;break;case 27:if(r.wrap){for(;l<32;){if(0===o)break e;o--,u|=n[s++]<<l,l+=8}if(c-=h,e.total_out+=c,r.total+=c,c&&(e.adler=r.check=r.flags?B(r.check,i,c,a-c):O(r.check,i,c,a-c)),c=h,(r.flags?u:L(u))!==r.check){e.msg="incorrect data check",r.mode=30;break}l=u=0}r.mode=28;case 28:if(r.wrap&&r.flags){for(;l<32;){if(0===o)break e;o--,u+=n[s++]<<l,l+=8}if(u!==(4294967295&r.total)){e.msg="incorrect length check",r.mode=30;break}l=u=0}r.mode=29;case 29:x=1;break e;case 30:x=-3;break e;case 31:return-4;case 32:default:return U}return e.next_out=a,e.avail_out=h,e.next_in=s,e.avail_in=o,r.hold=u,r.bits=l,(r.wsize||c!==e.avail_out&&r.mode<30&&(r.mode<27||4!==t))&&Z(e,e.output,e.next_out,c-e.avail_out)?(r.mode=31,-4):(f-=e.avail_in,c-=e.avail_out,e.total_in+=f,e.total_out+=c,r.total+=c,r.wrap&&c&&(e.adler=r.check=r.flags?B(r.check,i,c,e.next_out-c):O(r.check,i,c,e.next_out-c)),e.data_type=r.bits+(r.last?64:0)+(12===r.mode?128:0)+(20===r.mode||15===r.mode?256:0),(0==f&&0===c||4===t)&&x===N&&(x=-5),x)},r.inflateEnd=function(e){if(!e||!e.state)return U;var t=e.state;return t.window&&(t.window=null),e.state=null,N},r.inflateGetHeader=function(e,t){var r;return e&&e.state?0==(2&(r=e.state).wrap)?U:((r.head=t).done=!1,N):U},r.inflateSetDictionary=function(e,t){var r,n=t.length;return e&&e.state?0!==(r=e.state).wrap&&11!==r.mode?U:11===r.mode&&O(1,t,n,0)!==r.check?-3:Z(e,t,n,n)?(r.mode=31,-4):(r.havedict=1,N):U},r.inflateInfo="pako inflate (from Nodeca project)"},{"../utils/common":41,"./adler32":43,"./crc32":45,"./inffast":48,"./inftrees":50}],50:[function(e,t,r){"use strict";var D=e("../utils/common"),F=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258,0,0],N=[16,16,16,16,16,16,16,16,17,17,17,17,18,18,18,18,19,19,19,19,20,20,20,20,21,21,21,21,16,72,78],U=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577,0,0],P=[16,16,16,16,17,17,18,18,19,19,20,20,21,21,22,22,23,23,24,24,25,25,26,26,27,27,28,28,29,29,64,64];t.exports=function(e,t,r,n,i,s,a,o){var h,u,l,f,c,d,p,m,_,g=o.bits,b=0,v=0,y=0,w=0,k=0,x=0,S=0,z=0,C=0,E=0,A=null,I=0,O=new D.Buf16(16),B=new D.Buf16(16),R=null,T=0;for(b=0;b<=15;b++)O[b]=0;for(v=0;v<n;v++)O[t[r+v]]++;for(k=g,w=15;1<=w&&0===O[w];w--);if(w<k&&(k=w),0===w)return i[s++]=20971520,i[s++]=20971520,o.bits=1,0;for(y=1;y<w&&0===O[y];y++);for(k<y&&(k=y),b=z=1;b<=15;b++)if(z<<=1,(z-=O[b])<0)return-1;if(0<z&&(0===e||1!==w))return-1;for(B[1]=0,b=1;b<15;b++)B[b+1]=B[b]+O[b];for(v=0;v<n;v++)0!==t[r+v]&&(a[B[t[r+v]]++]=v);if(d=0===e?(A=R=a,19):1===e?(A=F,I-=257,R=N,T-=257,256):(A=U,R=P,-1),b=y,c=s,S=v=E=0,l=-1,f=(C=1<<(x=k))-1,1===e&&852<C||2===e&&592<C)return 1;for(;;){for(p=b-S,_=a[v]<d?(m=0,a[v]):a[v]>d?(m=R[T+a[v]],A[I+a[v]]):(m=96,0),h=1<<b-S,y=u=1<<x;i[c+(E>>S)+(u-=h)]=p<<24|m<<16|_|0,0!==u;);for(h=1<<b-1;E&h;)h>>=1;if(0!==h?(E&=h-1,E+=h):E=0,v++,0==--O[b]){if(b===w)break;b=t[r+a[v]]}if(k<b&&(E&f)!==l){for(0===S&&(S=k),c+=y,z=1<<(x=b-S);x+S<w&&!((z-=O[x+S])<=0);)x++,z<<=1;if(C+=1<<x,1===e&&852<C||2===e&&592<C)return 1;i[l=E&f]=k<<24|x<<16|c-s|0}}return 0!==E&&(i[c+E]=b-S<<24|64<<16|0),o.bits=k,0}},{"../utils/common":41}],51:[function(e,t,r){"use strict";t.exports={2:"need dictionary",1:"stream end",0:"","-1":"file error","-2":"stream error","-3":"data error","-4":"insufficient memory","-5":"buffer error","-6":"incompatible version"}},{}],52:[function(e,t,r){"use strict";var i=e("../utils/common"),o=0,h=1;function n(e){for(var t=e.length;0<=--t;)e[t]=0}var s=0,a=29,u=256,l=u+1+a,f=30,c=19,_=2*l+1,g=15,d=16,p=7,m=256,b=16,v=17,y=18,w=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],k=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],x=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,3,7],S=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],z=new Array(2*(l+2));n(z);var C=new Array(2*f);n(C);var E=new Array(512);n(E);var A=new Array(256);n(A);var I=new Array(a);n(I);var O,B,R,T=new Array(f);function D(e,t,r,n,i){this.static_tree=e,this.extra_bits=t,this.extra_base=r,this.elems=n,this.max_length=i,this.has_stree=e&&e.length}function F(e,t){this.dyn_tree=e,this.max_code=0,this.stat_desc=t}function N(e){return e<256?E[e]:E[256+(e>>>7)]}function U(e,t){e.pending_buf[e.pending++]=255&t,e.pending_buf[e.pending++]=t>>>8&255}function P(e,t,r){e.bi_valid>d-r?(e.bi_buf|=t<<e.bi_valid&65535,U(e,e.bi_buf),e.bi_buf=t>>d-e.bi_valid,e.bi_valid+=r-d):(e.bi_buf|=t<<e.bi_valid&65535,e.bi_valid+=r)}function L(e,t,r){P(e,r[2*t],r[2*t+1])}function j(e,t){for(var r=0;r|=1&e,e>>>=1,r<<=1,0<--t;);return r>>>1}function Z(e,t,r){var n,i,s=new Array(g+1),a=0;for(n=1;n<=g;n++)s[n]=a=a+r[n-1]<<1;for(i=0;i<=t;i++){var o=e[2*i+1];0!==o&&(e[2*i]=j(s[o]++,o))}}function W(e){var t;for(t=0;t<l;t++)e.dyn_ltree[2*t]=0;for(t=0;t<f;t++)e.dyn_dtree[2*t]=0;for(t=0;t<c;t++)e.bl_tree[2*t]=0;e.dyn_ltree[2*m]=1,e.opt_len=e.static_len=0,e.last_lit=e.matches=0}function M(e){8<e.bi_valid?U(e,e.bi_buf):0<e.bi_valid&&(e.pending_buf[e.pending++]=e.bi_buf),e.bi_buf=0,e.bi_valid=0}function H(e,t,r,n){var i=2*t,s=2*r;return e[i]<e[s]||e[i]===e[s]&&n[t]<=n[r]}function G(e,t,r){for(var n=e.heap[r],i=r<<1;i<=e.heap_len&&(i<e.heap_len&&H(t,e.heap[i+1],e.heap[i],e.depth)&&i++,!H(t,n,e.heap[i],e.depth));)e.heap[r]=e.heap[i],r=i,i<<=1;e.heap[r]=n}function K(e,t,r){var n,i,s,a,o=0;if(0!==e.last_lit)for(;n=e.pending_buf[e.d_buf+2*o]<<8|e.pending_buf[e.d_buf+2*o+1],i=e.pending_buf[e.l_buf+o],o++,0===n?L(e,i,t):(L(e,(s=A[i])+u+1,t),0!==(a=w[s])&&P(e,i-=I[s],a),L(e,s=N(--n),r),0!==(a=k[s])&&P(e,n-=T[s],a)),o<e.last_lit;);L(e,m,t)}function Y(e,t){var r,n,i,s=t.dyn_tree,a=t.stat_desc.static_tree,o=t.stat_desc.has_stree,h=t.stat_desc.elems,u=-1;for(e.heap_len=0,e.heap_max=_,r=0;r<h;r++)0!==s[2*r]?(e.heap[++e.heap_len]=u=r,e.depth[r]=0):s[2*r+1]=0;for(;e.heap_len<2;)s[2*(i=e.heap[++e.heap_len]=u<2?++u:0)]=1,e.depth[i]=0,e.opt_len--,o&&(e.static_len-=a[2*i+1]);for(t.max_code=u,r=e.heap_len>>1;1<=r;r--)G(e,s,r);for(i=h;r=e.heap[1],e.heap[1]=e.heap[e.heap_len--],G(e,s,1),n=e.heap[1],e.heap[--e.heap_max]=r,e.heap[--e.heap_max]=n,s[2*i]=s[2*r]+s[2*n],e.depth[i]=(e.depth[r]>=e.depth[n]?e.depth[r]:e.depth[n])+1,s[2*r+1]=s[2*n+1]=i,e.heap[1]=i++,G(e,s,1),2<=e.heap_len;);e.heap[--e.heap_max]=e.heap[1],function(e,t){var r,n,i,s,a,o,h=t.dyn_tree,u=t.max_code,l=t.stat_desc.static_tree,f=t.stat_desc.has_stree,c=t.stat_desc.extra_bits,d=t.stat_desc.extra_base,p=t.stat_desc.max_length,m=0;for(s=0;s<=g;s++)e.bl_count[s]=0;for(h[2*e.heap[e.heap_max]+1]=0,r=e.heap_max+1;r<_;r++)p<(s=h[2*h[2*(n=e.heap[r])+1]+1]+1)&&(s=p,m++),h[2*n+1]=s,u<n||(e.bl_count[s]++,a=0,d<=n&&(a=c[n-d]),o=h[2*n],e.opt_len+=o*(s+a),f&&(e.static_len+=o*(l[2*n+1]+a)));if(0!==m){do{for(s=p-1;0===e.bl_count[s];)s--;e.bl_count[s]--,e.bl_count[s+1]+=2,e.bl_count[p]--,m-=2}while(0<m);for(s=p;0!==s;s--)for(n=e.bl_count[s];0!==n;)u<(i=e.heap[--r])||(h[2*i+1]!==s&&(e.opt_len+=(s-h[2*i+1])*h[2*i],h[2*i+1]=s),n--)}}(e,t),Z(s,u,e.bl_count)}function X(e,t,r){var n,i,s=-1,a=t[1],o=0,h=7,u=4;for(0===a&&(h=138,u=3),t[2*(r+1)+1]=65535,n=0;n<=r;n++)i=a,a=t[2*(n+1)+1],++o<h&&i===a||(o<u?e.bl_tree[2*i]+=o:0!==i?(i!==s&&e.bl_tree[2*i]++,e.bl_tree[2*b]++):o<=10?e.bl_tree[2*v]++:e.bl_tree[2*y]++,s=i,u=(o=0)===a?(h=138,3):i===a?(h=6,3):(h=7,4))}function V(e,t,r){var n,i,s=-1,a=t[1],o=0,h=7,u=4;for(0===a&&(h=138,u=3),n=0;n<=r;n++)if(i=a,a=t[2*(n+1)+1],!(++o<h&&i===a)){if(o<u)for(;L(e,i,e.bl_tree),0!=--o;);else 0!==i?(i!==s&&(L(e,i,e.bl_tree),o--),L(e,b,e.bl_tree),P(e,o-3,2)):o<=10?(L(e,v,e.bl_tree),P(e,o-3,3)):(L(e,y,e.bl_tree),P(e,o-11,7));s=i,u=(o=0)===a?(h=138,3):i===a?(h=6,3):(h=7,4)}}n(T);var q=!1;function J(e,t,r,n){P(e,(s<<1)+(n?1:0),3),function(e,t,r,n){M(e),n&&(U(e,r),U(e,~r)),i.arraySet(e.pending_buf,e.window,t,r,e.pending),e.pending+=r}(e,t,r,!0)}r._tr_init=function(e){q||(function(){var e,t,r,n,i,s=new Array(g+1);for(n=r=0;n<a-1;n++)for(I[n]=r,e=0;e<1<<w[n];e++)A[r++]=n;for(A[r-1]=n,n=i=0;n<16;n++)for(T[n]=i,e=0;e<1<<k[n];e++)E[i++]=n;for(i>>=7;n<f;n++)for(T[n]=i<<7,e=0;e<1<<k[n]-7;e++)E[256+i++]=n;for(t=0;t<=g;t++)s[t]=0;for(e=0;e<=143;)z[2*e+1]=8,e++,s[8]++;for(;e<=255;)z[2*e+1]=9,e++,s[9]++;for(;e<=279;)z[2*e+1]=7,e++,s[7]++;for(;e<=287;)z[2*e+1]=8,e++,s[8]++;for(Z(z,l+1,s),e=0;e<f;e++)C[2*e+1]=5,C[2*e]=j(e,5);O=new D(z,w,u+1,l,g),B=new D(C,k,0,f,g),R=new D(new Array(0),x,0,c,p)}(),q=!0),e.l_desc=new F(e.dyn_ltree,O),e.d_desc=new F(e.dyn_dtree,B),e.bl_desc=new F(e.bl_tree,R),e.bi_buf=0,e.bi_valid=0,W(e)},r._tr_stored_block=J,r._tr_flush_block=function(e,t,r,n){var i,s,a=0;0<e.level?(2===e.strm.data_type&&(e.strm.data_type=function(e){var t,r=4093624447;for(t=0;t<=31;t++,r>>>=1)if(1&r&&0!==e.dyn_ltree[2*t])return o;if(0!==e.dyn_ltree[18]||0!==e.dyn_ltree[20]||0!==e.dyn_ltree[26])return h;for(t=32;t<u;t++)if(0!==e.dyn_ltree[2*t])return h;return o}(e)),Y(e,e.l_desc),Y(e,e.d_desc),a=function(e){var t;for(X(e,e.dyn_ltree,e.l_desc.max_code),X(e,e.dyn_dtree,e.d_desc.max_code),Y(e,e.bl_desc),t=c-1;3<=t&&0===e.bl_tree[2*S[t]+1];t--);return e.opt_len+=3*(t+1)+5+5+4,t}(e),i=e.opt_len+3+7>>>3,(s=e.static_len+3+7>>>3)<=i&&(i=s)):i=s=r+5,r+4<=i&&-1!==t?J(e,t,r,n):4===e.strategy||s===i?(P(e,2+(n?1:0),3),K(e,z,C)):(P(e,4+(n?1:0),3),function(e,t,r,n){var i;for(P(e,t-257,5),P(e,r-1,5),P(e,n-4,4),i=0;i<n;i++)P(e,e.bl_tree[2*S[i]+1],3);V(e,e.dyn_ltree,t-1),V(e,e.dyn_dtree,r-1)}(e,e.l_desc.max_code+1,e.d_desc.max_code+1,a+1),K(e,e.dyn_ltree,e.dyn_dtree)),W(e),n&&M(e)},r._tr_tally=function(e,t,r){return e.pending_buf[e.d_buf+2*e.last_lit]=t>>>8&255,e.pending_buf[e.d_buf+2*e.last_lit+1]=255&t,e.pending_buf[e.l_buf+e.last_lit]=255&r,e.last_lit++,0===t?e.dyn_ltree[2*r]++:(e.matches++,t--,e.dyn_ltree[2*(A[r]+u+1)]++,e.dyn_dtree[2*N(t)]++),e.last_lit===e.lit_bufsize-1},r._tr_align=function(e){P(e,2,3),L(e,m,z),function(e){16===e.bi_valid?(U(e,e.bi_buf),e.bi_buf=0,e.bi_valid=0):8<=e.bi_valid&&(e.pending_buf[e.pending++]=255&e.bi_buf,e.bi_buf>>=8,e.bi_valid-=8)}(e)}},{"../utils/common":41}],53:[function(e,t,r){"use strict";t.exports=function(){this.input=null,this.next_in=0,this.avail_in=0,this.total_in=0,this.output=null,this.next_out=0,this.avail_out=0,this.total_out=0,this.msg="",this.state=null,this.data_type=2,this.adler=0}},{}],54:[function(e,t,r){(function(e){!function(r,n){"use strict";if(!r.setImmediate){var i,s,t,a,o=1,h={},u=!1,l=r.document,e=Object.getPrototypeOf&&Object.getPrototypeOf(r);e=e&&e.setTimeout?e:r,i="[object process]"==={}.toString.call(r.process)?function(e){process.nextTick(function(){c(e)})}:function(){if(r.postMessage&&!r.importScripts){var e=!0,t=r.onmessage;return r.onmessage=function(){e=!1},r.postMessage("","*"),r.onmessage=t,e}}()?(a="setImmediate$"+Math.random()+"$",r.addEventListener?r.addEventListener("message",d,!1):r.attachEvent("onmessage",d),function(e){r.postMessage(a+e,"*")}):r.MessageChannel?((t=new MessageChannel).port1.onmessage=function(e){c(e.data)},function(e){t.port2.postMessage(e)}):function(e){setTimeout(c,0,e)},e.setImmediate=function(e){"function"!=typeof e&&(e=new Function(""+e));for(var t=new Array(arguments.length-1),r=0;r<t.length;r++)t[r]=arguments[r+1];var n={callback:e,args:t};return h[o]=n,i(o),o++},e.clearImmediate=f}function f(e){delete h[e]}function c(e){if(u)setTimeout(c,0,e);else{var t=h[e];if(t){u=!0;try{!function(e){var t=e.callback,r=e.args;switch(r.length){case 0:t();break;case 1:t(r[0]);break;case 2:t(r[0],r[1]);break;case 3:t(r[0],r[1],r[2]);break;default:t.apply(n,r)}}(t)}finally{f(e),u=!1}}}}function d(e){e.source===r&&"string"==typeof e.data&&0===e.data.indexOf(a)&&c(+e.data.slice(a.length))}}("undefined"==typeof self?void 0===e?this:e:self)}).call(this,"undefined"!=typeof global?global:"undefined"!=typeof self?self:"undefined"!=typeof window?window:{})},{}]},{},[10])(10)});

return module.exports; })();

// Read-only excerpts from Vault Relay Mix 8.7.5. See ORIGINAL-SYNC-SOURCE.json.
const OriginalSyncReader = (() => {
// BEGIN ORIGINAL validGroup
function validGroup(value) {
  return /^vg-[a-z0-9]{16,40}$/.test(String(value || ''));
}
// END ORIGINAL validGroup

// BEGIN ORIGINAL safeRel
function safeRel(s) {
  if (typeof s !== 'string' || !s || s.length > 500 || s.includes('\\')
      || s.startsWith('/') || /^[A-Za-z]:/.test(s) || /[\x00-\x1f:*?\"<>|]/.test(s))
    return false;
  return s.split('/').every(x => x && x !== '.' && x !== '..'
    && !/[. ]$/.test(x) && !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(x)
    && !['__proto__','constructor','prototype'].includes(x));
}
// END ORIGINAL safeRel

// BEGIN ORIGINAL hashHelpers
function asBytes(input) {
  return input instanceof Uint8Array ? input : new Uint8Array(input);
}
function hex(bytes) {
  return Array.from(bytes, v => v.toString(16).padStart(2,'0')).join('');
}
async function sha256(input) {
  if (!globalThis.crypto || !crypto.subtle)
    throw Error('当前运行环境缺少 SHA-256 校验能力，已拒绝操作');
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', asBytes(input))));
}
// END ORIGINAL hashHelpers

const tools = {validGroup, safeRel, sha256};
return (() => {
// BEGIN ORIGINAL inventoryValidation
  'use strict';
  const FORMAT='vaultrelay.vault-inventory.v1';
  const MAX_FILES=15000, MAX_JSON=8*1024*1024, MAX_HASH_FILE=64*1024*1024;
  const MAX_EXPORT_FILES=120, MAX_EXPORT_TOTAL=90*1024*1024;
  const utf8=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
  const bytes=x=>x instanceof Uint8Array?x:
    x instanceof ArrayBuffer?new Uint8Array(x):new Uint8Array(x);
  const hash=x=>tools.sha256(bytes(x));
  const excluded=p=>/^(?:\.obsidian|vaultrelay-transfer)(?:\/|$)/i.test(p);
  const allowed=p=>tools.safeRel(p)&&!excluded(p);
  function fail(m){throw Error(m);}
  function validGroup(x){return tools.validGroup(x);}
  function validDevice(x){return /^vr-[a-z0-9]{16,64}$/.test(String(x||''));}
  function checkRecord(f){
    return f && typeof f==='object'&&!Array.isArray(f)&&allowed(f.path)&&
      Number.isSafeInteger(f.size)&&f.size>=0 && f.size<=Number.MAX_SAFE_INTEGER &&
      /^[a-f0-9]{64}$/.test(f.sha256||'') &&
      (f.mtimeMs===null || Number.isSafeInteger(f.mtimeMs)&&f.mtimeMs>=0) &&
      (f.versionId===null||typeof f.versionId==='string'&&f.versionId.length<=128) &&
      [null,'upsert','delete'].includes(f.knownOp);
  }
  function validate(doc,group){
    if(!doc||typeof doc!=='object'||Array.isArray(doc)||
       doc.format!==FORMAT||doc.schema!==1||!validGroup(doc.groupId)||
       (group&&doc.groupId!==group)||!validDevice(doc.deviceId)||
       typeof doc.vaultName!=='string'||doc.vaultName.length>140||
       typeof doc.createdAt!=='string'||!Number.isFinite(Date.parse(doc.createdAt))||
       !Array.isArray(doc.files)||doc.files.length>MAX_FILES||
       !Array.isArray(doc.errors)||doc.errors.length>MAX_FILES||
       !Number.isSafeInteger(doc.fileCount)||doc.fileCount!==doc.files.length||
       !Number.isSafeInteger(doc.totalBytes)||doc.totalBytes<0||
       !/^[a-f0-9]{64}$/.test(doc.contentFingerprint||''))
      fail('知识库信息清单格式、设备身份或 GroupID 不合法');
    const seen=new Set();let total=0,prev='';
    for(const f of doc.files){
      if(!checkRecord(f))fail('知识库清单包含不安全或无效文件记录');
      const key=f.path.normalize('NFC').toLowerCase();
      if(seen.has(key)||prev && f.path.localeCompare(prev,'en')<0)
        fail('知识库清单文件路径重复、大小写冲突或顺序异常');
      seen.add(key);prev=f.path;total+=f.size;
      if(!Number.isSafeInteger(total))fail('知识库清单总大小溢出');
    }
    if(total!==doc.totalBytes)fail('知识库清单文件大小汇总不匹配');
    for(const err of doc.errors){
      if(!err||typeof err.path!=='string'||!allowed(err.path)||
         typeof err.reason!=='string'||err.reason.length>240)
        fail('知识库清单异常文件信息不合法');
    }
    return doc;
  }
  async function fingerprint(files){
    return hash(utf8.encode(JSON.stringify(files.map(f=>[f.path,f.size,f.sha256]))));
  }
// END ORIGINAL inventoryValidation

// BEGIN ORIGINAL parse
  async function parse(source,group){
    const raw=bytes(source);
    if(raw.length<64||raw.length>MAX_JSON)fail('知识库信息清单大小不合法或超过 8 MiB');
    let doc;
    try{doc=JSON.parse(decoder.decode(raw));}catch(_){fail('知识库信息清单不是合法 UTF-8 JSON');}
    validate(doc,group);
    if(await fingerprint(doc.files)!==doc.contentFingerprint)
      fail('知识库清单内容指纹不匹配：文件条目可能被更改');
    return doc;
  }
// END ORIGINAL parse
  return {parse, fingerprint, safeRel, asBytes, sha256};
})();
})();

// Original shared-info excerpts from Vault Relay Mix 8.7.5; see ORIGINAL-SYNC-SOURCE.json.
const OriginalSharedInfo = (() => {
const VR527UI = (() => {
// BEGIN ORIGINAL normalizeCloudPath
  function normalizeCloudPath(value){
    const raw=String(value||'').trim().replace(/\\/g,'/');
    if(!raw)return '';
    if(!raw.startsWith('/')||raw.length>1000||/[\x00-\x1f\x7f]/.test(raw)||
       raw.split('/').some(x=>x==='.'||x==='..'))throw Error('请填写以 / 开头的网盘目录，不填写网址或 Windows 盘符');
    return '/'+raw.split('/').filter(Boolean).join('/');
  }
// END ORIGINAL normalizeCloudPath

// BEGIN ORIGINAL directoryTarget
  function directoryTarget(value,space='synchronization'){
    const input=String(value||'');
    if(/[\x00-\x1f\x7f\\]/.test(input))throw Error('百度网盘同步空间共享目录包含无效字符');
    const raw=input.trim();
    if(!['synchronization','main'].includes(space))throw Error('请选择同步空间或普通网盘');
    let path=raw;
    if(!raw.startsWith('/')){
      let url;
      try{url=new URL(raw);}catch(_){throw Error('请填写以 / 开头的目录，或官方 HTTPS 目录网址');}
      if(!/^https:\/\/pan\.baidu\.com\/disk\/(main|synchronization)#\/index\?/.test(raw) ||
         url.protocol!=='https:' || url.host!=='pan.baidu.com' || url.username || url.password ||
         !['/disk/main','/disk/synchronization'].includes(url.pathname) || url.search || !url.hash.startsWith('#/index?'))
        throw Error('只接受百度网盘官方 HTTPS 目录网址，不接受分享链接');
      const params=new URLSearchParams(url.hash.slice(8));
      if(params.getAll('path').length!==1)throw Error('目录网址必须包含唯一目录路径');
      path=params.get('path');space=url.pathname==='/disk/synchronization'?'synchronization':'main';
      // A main-route upload URL may address an explicit workspace path.
      if(path==='/_pcs_.workspace'||path.startsWith('/_pcs_.workspace/'))space='synchronization';
    }
    if(!path || /[\x00-\x1f\x7f\\]/.test(path) || /%[0-9a-f]{2}/i.test(path))
      throw Error('目录为空或含有不安全的编码');
    path=normalizeCloudPath(path);
    if(space==='synchronization' && path!=='/_pcs_.workspace' && !path.startsWith('/_pcs_.workspace/'))
      path='/_pcs_.workspace'+(path==='/'?'':path);
    if(space==='main' && (path==='/_pcs_.workspace'||path.startsWith('/_pcs_.workspace/')))
      throw Error('该完整路径属于同步空间，请选择同步空间');
    return {space,path};
  }
  function syncSpaceTarget(value){return directoryTarget(value,'synchronization');}
// END ORIGINAL directoryTarget
return {directoryTarget, syncSpaceTarget};
})();
const VR70Privacy = (() => {
// BEGIN ORIGINAL privacyKey
  const key=p=>JSON.stringify([p.data.groupId,p.engine?.state?.deviceId]);
// END ORIGINAL privacyKey
return {key};
})();
// BEGIN ORIGINAL sharedScope
  const scope=p=>VR70Privacy.key(p),clone=x=>JSON.parse(JSON.stringify(x));
// END ORIGINAL sharedScope

// BEGIN ORIGINAL sharedQueues
  const deviceJobs=new WeakMap(),basicInfoViews=new WeakMap();
// END ORIGINAL sharedQueues

// BEGIN ORIGINAL changeDevices
  function changeDevices(p,change,save){
    const key=scope(p);
    const job=(deviceJobs.get(p)||Promise.resolve()).catch(()=>{}).then(async()=>{
      if(key!==scope(p))throw Error('群组或设备已变化，请重新打开');
      const records=p.data.v71Devices||={};
      const previous=records[key],rows=clone(previous||[]);
      if(change(rows)===false){await save?.();return false;}
      records[key]=rows;
      try{await (save?save():p.persistTransport());}catch(error){if(previous)records[key]=previous;else delete records[key];throw error;}
      return true;
    });
    deviceJobs.set(p,job);return job;
  }
// END ORIGINAL changeDevices

// BEGIN ORIGINAL discover
  async function discover(p,identity,previousName,save){
    const id=identity.card.deviceId;
    if(id===p.engine.state.deviceId||identity.card.groupId!==p.data.groupId){await save?.();return false;}
    return changeDevices(p,rows=>{
      const row=rows.find(item=>item.id===id);
      if(!row){
        rows.push({id,publicId:identity.id,name:identity.name,nameSource:'automatic'});
        return;
      }
      const nameSource=row.nameSource||(!row.name||row.name===previousName?'automatic':'manual');
      const name=nameSource==='automatic'?identity.name:row.name;
      if(row.nameSource===nameSource&&row.name===name)return false;
      Object.assign(row,{nameSource,name});
    },save);
  }
// END ORIGINAL discover

// BEGIN ORIGINAL downloadDirectories
  function downloadDirectory(data){return data.downloadDirectoryTarget;}
  function legacyDownloadDirectory(data){
    const target=data.cloudDirectoryTarget;
    // A received upload directory is only for uploading, even in synchronization space.
    return target?.fromPackage?null:target;
  }
// END ORIGINAL downloadDirectories

// BEGIN ORIGINAL parsePublic
  function parsePublic(doc,identity){
    const r=doc.sharedBasic;
    if(!identity||!r||r.groupId!==doc.groupId||r.deviceId!==doc.deviceId)return null;
    const short=v=>typeof v==='string'&&/^[A-Z][a-z]{1,2}[0-9]$/.test(v)?v:'';
    const name=typeof r.groupName==='string'&&r.groupName.length<=80&&!/[\x00-\x1f\x7f]/.test(r.groupName)?r.groupName:'';
    let path;
    if(typeof r.downloadPath==='string'&&r.downloadPath.length<=900)try{
      const value=VR527UI.syncSpaceTarget(r.downloadPath);
      if(value.path===r.downloadPath&&value.space==='synchronization')path=value.path;
    }catch(_){}
    let uploadDirectory;
    const upload=r.uploadDirectory;
    if(typeof upload?.path==='string'&&['main','synchronization'].includes(upload.space))try{
      const value=VR527UI.directoryTarget(upload.path,upload.space);
      if(value.path===upload.path&&value.space===upload.space)uploadDirectory=value;
    }catch(_){}
    return {groupId:r.groupId,deviceId:r.deviceId,deviceShortName:short(r.deviceShortName),groupName:name,
      groupShortName:short(r.groupShortName),downloadPath:path,uploadDirectory,managed:r.managed===true};
  }
// END ORIGINAL parsePublic

// BEGIN ORIGINAL updateGroup
  function updateGroup(p,record){
    const d=p.data;
    if(!record||record.groupId!==d.groupId||record.deviceId===p.engine?.state?.deviceId)return ()=>{};
    const owner=d.vr713GroupOwner;
    const savedUpload=d.cloudDirectoryTarget;
    const fillUpload=record.uploadDirectory&&!(savedUpload?.groupId===d.groupId&&savedUpload.path);
    // A configured legacy destination remains local until its owner supplies a matching directory.
    const savedDownload=(downloadDirectory(d)||legacyDownloadDirectory(d))?.path;
    const updateGroupDetails=owner?owner===record.deviceId:record.downloadPath&&(!savedDownload||savedDownload===record.downloadPath);
    const fields=updateGroupDetails?['vr713GroupOwner','downloadDirectoryTarget','groupName','groupShortName']:[];
    if(fillUpload)fields.push('cloudDirectoryTarget');
    const before=fields.map(k=>[k,Object.hasOwn(d,k),d[k]]);
    if(updateGroupDetails){
      d.vr713GroupOwner=record.deviceId;
      if(record.downloadPath)d.downloadDirectoryTarget={groupId:d.groupId,space:'synchronization',path:record.downloadPath};
      if(record.groupName)d.groupName=record.groupName;
      if(record.groupShortName)d.groupShortName=record.groupShortName;
    }
    if(fillUpload)d.cloudDirectoryTarget={groupId:d.groupId,...record.uploadDirectory,fromPackage:true};
    return ()=>{for(const [k,had,value] of before)if(had)d[k]=value;else delete d[k];};
  }
// END ORIGINAL updateGroup
return {parsePublic, discover, updateGroup};
})();

// Original 8.7.5 outer ZIP, inventory-envelope and signature units. See ORIGINAL-SYNC-SOURCE.json.
const OriginalEnvelope = (() => {
const {safeRel,asBytes,sha256}=OriginalSyncReader;
// BEGIN ORIGINAL outerNames
const privateZipPath=/^private\/[a-f0-9]{32}\.zip$/;
const isPrivateZip=path=>path==='private/sealed.zip'||privateZipPath.test(path);
const VR_PACKAGE_MANIFEST='vaultrelay-package.json';
const VR_CONTENT_MANIFEST='vaultrelay-content.json';
const VR_SEALED_MANIFEST='vaultrelay-sealed.json';
const VR_LEGACY_MANIFEST='manifest.json'; // Identify obsolete archives without opening their manifest.
class VRRetiredZipError extends Error {
  constructor(){super('旧格式增量 ZIP 已停用，请重新生成增量包');}
}
// END ORIGINAL outerNames

// BEGIN ORIGINAL zipLimits
const MAX_FILES = 120;
const MAX_ITEM_BYTES = 30 * 1024 * 1024;
const MAX_BUNDLE_BYTES = 75 * 1024 * 1024;
const utf8 = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', {fatal:true});

// END ORIGINAL zipLimits

// BEGIN ORIGINAL safeEntry
function safeEntry(s) {
  return safeRel(s) && (/^(content|info|ack)\/.+$/.test(s)||isPrivateZip(s));
}
// END ORIGINAL safeEntry

// BEGIN ORIGINAL zipJoinAndCRC
function joinBytes(parts) {
  let n = 0;
  for (const part of parts) n += part.length;
  const out = new Uint8Array(n);
  let i = 0;
  for (const part of parts) { out.set(part,i); i += part.length; }
  return out;
}
let crcTable;
function crc32(u8) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n=0; n<256; n++) {
      let c=n;
      for (let k=0; k<8; k++) c=(c&1)?((c>>>1)^0xedb88320):(c>>>1);
      crcTable[n]=c>>>0;
    }
  }
  let c=0xffffffff;
  for (const v of u8) c=crcTable[(c^v)&255]^(c>>>8);
  return (c^0xffffffff)>>>0;
}

// END ORIGINAL zipJoinAndCRC

// BEGIN ORIGINAL zipCodec
function zipEncode(entries) {
  if (entries.length > MAX_FILES + 1 + (entries.some(e=>e.name==='sync-inventory.json')?1:0)) throw Error('文件数超过上限');
  let localOffset=0, centralLength=0;
  const locals=[], centrals=[];
  for (const {name, data:raw} of entries) {
    if (!safeRel(name)) throw Error('ZIP 文件名不安全');
    const nameData=utf8.encode(name), data=asBytes(raw);
    if (nameData.length>65535 || data.length>MAX_ITEM_BYTES) throw Error('文件过大');
    const crc=crc32(data);
    const local=new Uint8Array(30+nameData.length), a=new DataView(local.buffer);
    a.setUint32(0,0x04034b50,true);
    a.setUint16(4,20,true); a.setUint16(6,0x0800,true);
    a.setUint16(8,0,true); a.setUint16(10,0,true); a.setUint16(12,0x21,true);
    a.setUint32(14,crc,true); a.setUint32(18,data.length,true);
    a.setUint32(22,data.length,true); a.setUint16(26,nameData.length,true);
    local.set(nameData,30);
    const central=new Uint8Array(46+nameData.length), b=new DataView(central.buffer);
    b.setUint32(0,0x02014b50,true);
    b.setUint16(4,20,true); b.setUint16(6,20,true);
    b.setUint16(8,0x0800,true); b.setUint16(10,0,true);
    b.setUint16(12,0,true); b.setUint16(14,0x21,true);
    b.setUint32(16,crc,true); b.setUint32(20,data.length,true);
    b.setUint32(24,data.length,true); b.setUint16(28,nameData.length,true);
    b.setUint32(42,localOffset,true); central.set(nameData,46);
    locals.push(local,data); centrals.push(central);
    localOffset+=local.length+data.length; centralLength+=central.length;
    if (localOffset+centralLength>MAX_BUNDLE_BYTES) throw Error('增量 ZIP 超出体积限制');
  }
  const end=new Uint8Array(22), e=new DataView(end.buffer);
  e.setUint32(0,0x06054b50,true);
  e.setUint16(8,entries.length,true); e.setUint16(10,entries.length,true);
  e.setUint32(12,centralLength,true); e.setUint32(16,localOffset,true);
  return joinBytes([...locals,...centrals,end]);
}
function zipDecode(input) {
  const data=asBytes(input);
  if (data.length < 22 || data.length > MAX_BUNDLE_BYTES) throw Error('增量 ZIP 体积异常');
  const v=new DataView(data.buffer,data.byteOffset,data.byteLength);
  let end=-1;
  for (let i=data.length-22; i>=Math.max(0,data.length-65557); i--) {
    if (v.getUint32(i,true)===0x06054b50 && i+22+v.getUint16(i+20,true)===data.length) {
      end=i; break;
    }
  }
  if (end<0) throw Error('ZIP 目录不完整');
  if (v.getUint16(end+4,true)!==0 || v.getUint16(end+6,true)!==0)
    throw Error('不支持分卷 ZIP');
  const count=v.getUint16(end+10,true), length=v.getUint32(end+12,true);
  const offset=v.getUint32(end+16,true);
  if (count>MAX_FILES+2 || offset+length!==end) throw Error('ZIP 目录长度无效');
  const files=new Map();
  let cursor=offset, total=0;
  for (let n=0; n<count; n++) {
    if (cursor+46>end || v.getUint32(cursor,true)!==0x02014b50)
      throw Error('ZIP 中央目录损坏');
    const flags=v.getUint16(cursor+8,true), method=v.getUint16(cursor+10,true);
    const crc=v.getUint32(cursor+16,true);
    const packed=v.getUint32(cursor+20,true), original=v.getUint32(cursor+24,true);
    const nameLen=v.getUint16(cursor+28,true), extra=v.getUint16(cursor+30,true);
    const comment=v.getUint16(cursor+32,true), localPos=v.getUint32(cursor+42,true);
    const next=cursor+46+nameLen+extra+comment;
    if (next>end || (flags&1) || (flags&0x0800)===0 || method!==0 || packed!==original
        || original>MAX_ITEM_BYTES)
      throw Error('ZIP 条目类型或大小不符合外层协议');
    const nameBytes=data.slice(cursor+46,cursor+46+nameLen);
    const name=utf8Decoder.decode(nameBytes);
    if (!safeRel(name) || files.has(name)) throw Error('检测到重复或不安全的 ZIP 路径');
    if (localPos+30>offset || v.getUint32(localPos,true)!==0x04034b50)
      throw Error('本地 ZIP 文件头损坏');
    const localNameLength=v.getUint16(localPos+26,true);
    const localExtraLength=v.getUint16(localPos+28,true);
    const localNameStart=localPos+30;
    if (v.getUint16(localPos+8,true)!==0 || localNameLength!==nameLen
        || localNameStart+nameLen+localExtraLength>offset)
      throw Error('ZIP 本地文件头与目录不一致');
    const localName=data.subarray(localNameStart,localNameStart+nameLen);
    if (localName.some((byte,index)=>byte!==nameBytes[index]))
      throw Error('ZIP 中央目录与本地文件名不一致');
    const start=localNameStart+nameLen+localExtraLength;
    if (start+original>offset) throw Error('ZIP 数据边界异常');
    const part=data.slice(start,start+original);
    if (crc32(part)!==crc) throw Error('ZIP CRC 校验失败：'+name);
    total+=original;
    if (total>MAX_BUNDLE_BYTES) throw Error('解包总体积超限');
    files.set(name,part);
    cursor=next;
  }
  if (cursor!==end) throw Error('ZIP 目录残留异常数据');
  return files;
}
// END ORIGINAL zipCodec

// BEGIN ORIGINAL acceptedManifest
  function acceptedManifest(bytes,groupId) {
    const files=zipDecode(bytes);
    const meta=files.get(VR_PACKAGE_MANIFEST);
    if(files.has(VR_LEGACY_MANIFEST))throw new VRRetiredZipError();
    if(!meta)throw Error('增量 ZIP 缺少包清单');
    let m;
    try { m=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(meta)); }
    catch(_) { throw Error('增量包清单无效'); }
    if(m.format!=='vault-relay-transport-envelope'||m.schema!==1)
      throw Error('增量包格式不兼容');
    if(m.groupId!==groupId) throw Error('GroupID 不匹配');
    if(typeof m.bundleId!=='string'||!/^br-[A-Za-z0-9_-]{10,80}$/.test(m.bundleId))
      throw Error('包唯一标识无效');
    if(!Array.isArray(m.files)||m.files.length<1||m.files.length>MAX_FILES
      ||m.files.length+1+(m.syncInventory?1:0)!==files.size) throw Error('清单文件数量不匹配');
    const names=new Set();
    for(const entry of m.files) {
      if(typeof entry?.path==='string'&&entry.path.startsWith('ack/'))throw Error('旧版 ACK 增量包已停用，请重新生成 ZIP');
      if(!entry || !safeEntry(entry.path) || names.has(entry.path.normalize('NFC').toLowerCase()))
        throw Error('包含重复、大小写冲突或不安全的文件路径');
      names.add(entry.path.normalize('NFC').toLowerCase());
    }
    return {m,files};
  }
// END ORIGINAL acceptedManifest

const VR70Sealed = (() => {
  const tools={sha256};
  const OBS=require('obsidian');
  const identityFormat='vault-relay-device-key';
  const encoder=new TextEncoder();
// BEGIN ORIGINAL signatureAlgorithms
  const encryption={name:'RSA-OAEP',hash:'SHA-256'},signing={name:'ECDSA',namedCurve:'P-256'};
  const signature={name:'ECDSA',hash:'SHA-256'};
  const json=value=>encoder.encode(JSON.stringify(value));
// END ORIGINAL signatureAlgorithms

// BEGIN ORIGINAL base64AndSubtle
  const subtle=()=>globalThis.crypto?.subtle||(OBS.Platform.isDesktopApp?require('node:crypto').webcrypto.subtle:null);
  const to64=bytes=>{
    const data=new Uint8Array(bytes);let result='';
    for(let i=0;i<data.length;i+=16384)result+=String.fromCharCode(...data.subarray(i,i+16384));
    return btoa(result);
  };
  function from64(value,max){
    if(typeof value!=='string'||value.length>Math.ceil(max/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))throw Error('设备密钥或加密数据格式无效');
    const data=Uint8Array.from(atob(value),char=>char.charCodeAt(0));
    if(data.length>max||to64(data)!==value)throw Error('设备密钥或加密数据编码无效');
    return data;
  }
// END ORIGINAL base64AndSubtle

// BEGIN ORIGINAL publicKeys
  async function publicKeys(card){
    const [verify,wrap]=await Promise.all([
      subtle().importKey('spki',from64(card.signingKey,180),signing,false,['verify']),
      subtle().importKey('spki',from64(card.encryptionKey,520),encryption,false,['encrypt'])
    ]);
    if(wrap.algorithm.modulusLength!==2048)throw Error('设备加密密钥长度无效');
    return {verify,wrap};
  }
  const publicPrefix='VR1';
  const requiresIdentity=id=>typeof id==='string'&&/^vr-k[a-f0-9]{63}$/.test(id);
  const shortId=async publicId=>'vr-k'+(await tools.sha256(encoder.encode(publicId))).slice(0,63);
// END ORIGINAL publicKeys

// BEGIN ORIGINAL identityAndEnvelope
  async function generateKeys(){
    if(!subtle())throw Error('当前 Obsidian 不提供设备加密功能');
    const [sign,wrap]=await Promise.all([
      subtle().generateKey(signing,true,['sign','verify']),
      subtle().generateKey({...encryption,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},true,['encrypt','decrypt'])
    ]);
    const [signingKey,encryptionKey,signPrivate,wrapPrivate]=await Promise.all([
      subtle().exportKey('spki',sign.publicKey),subtle().exportKey('spki',wrap.publicKey),
      subtle().exportKey('pkcs8',sign.privateKey),subtle().exportKey('pkcs8',wrap.privateKey)
    ]);
    return {signingKey:to64(signingKey),encryptionKey:to64(encryptionKey),signPrivate:to64(signPrivate),wrapPrivate:to64(wrapPrivate)};
  }
  async function createIdentity(){
    const keys=await generateKeys();
    const publicId=[publicPrefix,keys.signingKey,keys.encryptionKey].join('.');
    return {...keys,publicId,deviceId:await shortId(publicId)};
  }
  async function readIdentity(publicId,groupId){
    if(typeof publicId!=='string'||publicId.length>940)throw Error('设备 ID 格式无效');
    const [prefix,signingKey,encryptionKey,extra]=publicId.split('.');
    if(prefix!==publicPrefix||!signingKey||!encryptionKey||extra!==undefined)throw Error('请填写完整的设备 ID');
    const card={format:identityFormat,groupId,deviceId:await shortId(publicId),signingKey,encryptionKey};
    return {card,keys:await publicKeys(card)};
  }
  const envelopeMessage=manifest=>json(['vault-relay-envelope-v1',manifest]);
  async function signEnvelope(p,manifest){
    const local=p.data.v73Identity;
    if(!local)return;
    if(local.deviceId!==manifest.nativeSenderDeviceId||local.deviceId!==manifest.transportDeviceId)
      throw Error('增量包与本机设备身份不一致');
    const key=await subtle().importKey('pkcs8',from64(local.signPrivate,320),signing,false,['sign']);
    manifest.deviceSignature=to64(await subtle().sign(signature,key,envelopeMessage(manifest)));
  }
  async function verifyEnvelope(manifest,doc){
    if(!requiresIdentity(manifest.nativeSenderDeviceId)&&!requiresIdentity(manifest.transportDeviceId)&&doc?.deviceIdentity===undefined&&manifest.deviceSignature===undefined)return null;
    const identity=doc?.deviceIdentity;
    if(!identity||typeof identity.name!=='string'||identity.name.length>40||/[\x00-\x1f\x7f]/.test(identity.name))
      throw Error('增量包缺少有效的设备身份');
    const {card,keys}=await readIdentity(identity.id,manifest.groupId);
    const {deviceSignature,...body}=manifest;
    if(typeof deviceSignature!=='string')throw Error('增量包缺少设备签名');
    if(card.deviceId!==manifest.nativeSenderDeviceId||card.deviceId!==manifest.transportDeviceId||
      !await subtle().verify(signature,keys.verify,from64(deviceSignature,64),envelopeMessage(body)))
      throw Error('增量包设备签名不匹配');
    return {card,id:identity.id,name:identity.name};
  }
// END ORIGINAL identityAndEnvelope
  return {createIdentity,readIdentity,signEnvelope,verifyEnvelope};
})();
const inspectInventory = (() => {
const tools={sha256};
const VaultComparison=OriginalSyncReader,VRSharedInfo=OriginalSharedInfo;
// BEGIN ORIGINAL inventoryEnvelopeConstants
  const member='sync-inventory.json',encoder=new TextEncoder(),digest=tools.sha256;
  const idPattern=/^br-[a-zA-Z0-9-]{8,80}$/;
  const shaPattern=/^[a-f0-9]{64}$/;
  const devicePattern=/^vr-[a-z0-9]{16,64}$/;
  const receiptStates=['verified','processed','ignored'];
// END ORIGINAL inventoryEnvelopeConstants

// BEGIN ORIGINAL inspectInventory
  const labelPattern=/^VR-[A-Za-z0-9._-]{1,180}\.zip$/;
  function validLink(link){
    return link&&idPattern.test(link.id)&&labelPattern.test(link.name)&&
      (link.sha256===null||shaPattern.test(link.sha256));
  }
  async function inspectInventory(m,files){
    if(!m.syncInventory){await VR70Sealed.verifyEnvelope(m);return null;}
    const d=m.syncInventory,raw=files.get(member);
    if(d.path!==member||!raw||raw.length!==d.bytes||raw.length>8*1024*1024||await digest(raw)!==d.sha256 ||
      !idPattern.test(m.bundleId)||!Number.isFinite(Date.parse(m.createdAt))||
      !Number.isSafeInteger(d.sequence)||d.sequence<1||
      (d.sequence===1?d.previous!==null:!validLink(d.previous)||d.previous.id===m.bundleId))
      throw Error('增量包同步清单或前序信息校验失败');
    const doc=await VaultComparison.parse(raw,m.groupId);
    if(doc.deviceId!==m.nativeSenderDeviceId)throw Error('增量包同步清单来源不匹配');
    if(doc.syncPackages!==undefined&&(!Array.isArray(doc.syncPackages)||doc.syncPackages.length>120||
      doc.syncPackages.some(x=>!x||!labelPattern.test(x.name)||!shaPattern.test(x.sha256)||
        !['received','recycled','purged','sent-recycled'].includes(x.status))))throw Error('增量包随附的接收记录无效');
    if(doc.files.some(entry=>entry.sourceBundle!==undefined&&(!entry.versionId||!validLink(entry.sourceBundle)||
      !devicePattern.test(entry.sourceBundle.senderDeviceId))))throw Error('增量包的补包位置格式无效');
    if(doc.receipts!==undefined&&(!Array.isArray(doc.receipts)||doc.receipts.length>120||
      new Set(doc.receipts.map(row=>row?.sourceBundle?.sha256)).size!==doc.receipts.length||
      doc.receipts.some(row=>!row||!validLink(row.sourceBundle)||!shaPattern.test(row.sourceBundle.sha256)||
        !devicePattern.test(row.sourceBundle.senderDeviceId)||row.sourceBundle.senderDeviceId===doc.deviceId||
        !receiptStates.includes(row.state)||!Number.isFinite(Date.parse(row.updatedAt)))))
      throw Error('增量包随附的审核回执无效');
    const identity=await VR70Sealed.verifyEnvelope(m,doc);
    return {doc,identity,shared:VRSharedInfo.parsePublic(doc,identity),sequence:d.sequence,previous:d.previous,id:m.bundleId,createdAt:m.createdAt};
  }
// END ORIGINAL inspectInventory
return inspectInventory;
})();
return {acceptedManifest,zipEncode,zipDecode,sha256,inspectInventory,...VR70Sealed};
})();

// Original 8.7.5 content-package reader and Obsidian writer units. See ORIGINAL-SYNC-SOURCE.json.
const OriginalContent = (() => {
const VR_CONTENT_MANIFEST='vaultrelay-content.json';
const VR_LEGACY_MANIFEST='manifest.json';
class VRRetiredZipError extends Error {constructor(){super('旧格式增量 ZIP 已停用，请重新生成增量包');}}
// BEGIN ORIGINAL contentDestinationGuard
function isObsidianConfigPath(vault,path){
  if(typeof path!=='string')return false;
  const key=rel=>rel.normalize('NFC').toLowerCase().split('/').map(part=>part.replace(/[. ]+$/,'')).join('/');
  const target=key(path);
  const config=typeof vault?.configDir==='string'?key(vault.configDir.replace(/\/+$/,'')):'';
  return ['.obsidian',config].some(dir=>dir&&(target===dir||target.startsWith(dir+'/')));
}
function assertVaultContentDestination(vault,path){
  if(isObsidianConfigPath(vault,path))throw Error('Obsidian 配置目录受保护，不能导入或修改：'+path);
}
// END ORIGINAL contentDestinationGuard

// BEGIN ORIGINAL vaultContentWriter
const VR761Vault=(()=>{
  const buffer=raw=>{const b=new Uint8Array(raw);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
  function markdown(path,raw){
    if(!/\.(md|markdown)$/i.test(path))return null;
    try{const bytes=new Uint8Array(raw),value=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
      const encoded=new TextEncoder().encode(value);return encoded.length===bytes.length&&encoded.every((v,i)=>v===bytes[i])?value:null;
    }catch(_){return null;}
  }
  function indexed(vault,path){
    const file=vault.getAbstractFileByPath(path);
    if(!file||file.children)throw Error('正文已写入，但文件列表尚未更新；接收包保留，请重新审核：'+path);
    return file;
  }
  async function folders(vault,dir){
    let path='';for(const segment of dir.split('/').filter(Boolean)){
      path=path?path+'/'+segment:segment;
      const current=vault.getAbstractFileByPath(path);
      if(current){if(!current.children)throw Error('目标目录是文件：'+path);continue;}
      if(await vault.adapter.exists(path)){
        const stat=await vault.adapter.stat(path);if(stat?.type!=='folder')throw Error('目标目录不可写：'+path);
      }else await vault.createFolder(path);
    }
  }
  async function create(vault,path,raw){
    assertVaultContentDestination(vault,path);
    const parent=path.split('/').slice(0,-1).join('/');if(parent)await folders(vault,parent);
    if(await vault.adapter.exists(path))throw Error('目标刚刚出现，请重新审核：'+path);
    assertVaultContentDestination(vault,path);
    const value=markdown(path,raw);
    if(value!==null&&typeof vault.create==='function')await vault.create(path,value);
    else await vault.createBinary(path,buffer(raw));
    return indexed(vault,path);
  }
  async function modify(vault,file,raw){
    assertVaultContentDestination(vault,file.path);
    const value=markdown(file.path,raw);
    if(value!==null&&typeof vault.modify==='function')await vault.modify(file,value);
    else await vault.modifyBinary(file,buffer(raw));
    return indexed(vault,file.path);
  }
  return {create,modify,folders};
})();
// END ORIGINAL vaultContentWriter

const M = (() => {
// BEGIN ORIGINAL mobileContentManifest
const HASH=/^[a-f0-9]{64}$/;
const GROUP=/^vg-[a-z0-9]{16,40}$/;
const DEVICE=/^vr-[a-z0-9]{16,64}$/;
const PACK=/^[a-f0-9]{24,64}$/;
const MAX_ENTRIES=60;
const MAX_FILE=128*1024*1024;
const MAX_PACK=160*1024*1024;
const MAX_MANIFEST=1024*1024;
function check(ok,message){if(!ok)throw Error(message);}
// V4.0.12: two exact root directories and every descendant stay OUT of
// formal-note synchronization, on both case-sensitive and Windows vaults.
// This never deletes/moves files or changes the user's version history.
function isSyncExcludedPath(p){
  if(typeof p!=='string')return false;
  const first=p.split('/')[0].toLowerCase();
  return first==='.obsidian'||first==='vaultrelay-transfer';
}
function safePath(p){
  check(typeof p==='string'&&p.length>0&&p.length<=1024,'Invalid file path');
  check(!/[\\:\u0000-\u001f]/.test(p)&&!p.startsWith('/')&&!p.endsWith('/'),'Unsafe file path');
  const seg=p.split('/');
  check(seg.every(s=>s&&s!=='.'&&s!=='..'&&s!=='__proto__'&&s!=='constructor'&&s!=='prototype'),'Unsafe path segments');
  check(!isSyncExcludedPath(p),'Excluded sync working directory');
  // Preserve older internal/unsafe exclusions; no new rules for ordinary folders.
  check(!['.trash','.vault-relay-merge-drafts','Vault Relay 合并草稿','VaultRelay'].includes(seg[0]),'Excluded private directory');
  return p;
}
function validId(id,re,label){check(typeof id==='string'&&re.test(id),`Invalid ${label}`);return id;}
function validHash(h,label){check(typeof h==='string'&&HASH.test(h),`Invalid ${label}`);return h;}
function manifest(raw,group){
  check(raw&&typeof raw==='object'&&!Array.isArray(raw),'Invalid manifest');
  check(raw.format==='vaultrelay.content.v2','Unsupported pack format');
  validId(raw.vaultGroupId,GROUP,'group');
  if(group)check(raw.vaultGroupId===group,'Wrong Vault group');
  validId(raw.originDeviceId,DEVICE,'origin device');
  if(raw.originName!==undefined)
    check(typeof raw.originName==='string'&&raw.originName.length<=80 &&
      !/[\u0000-\u001f]/.test(raw.originName),'Invalid origin name');
  validId(raw.packId,PACK,'pack ID');
  check(Number.isSafeInteger(raw.originSeq)&&raw.originSeq>0,'Invalid sequence');
  check(typeof raw.createdAtUtc==='string'&&!Number.isNaN(Date.parse(raw.createdAtUtc)),'Invalid pack time');
  check(Array.isArray(raw.entries)&&raw.entries.length>0&&raw.entries.length<=MAX_ENTRIES,'Invalid entry count');
  const paths=new Set(),versions=new Set(),payloads=new Set();
  let total=0;
  for(let i=0;i<raw.entries.length;i++){
    const e=raw.entries[i];
    check(e&&typeof e==='object'&&!Array.isArray(e),'Invalid version entry');
    safePath(e.path);check(!paths.has(e.path),'Duplicate file path');paths.add(e.path);
    check(typeof e.versionId==='string'&&e.versionId===`${raw.packId}:${String(i+1).padStart(4,'0')}`,'Invalid version ID');
    check(!versions.has(e.versionId),'Duplicate version ID');versions.add(e.versionId);
    check(e.parentVersionId===null||(typeof e.parentVersionId==='string'&&/^[a-f0-9]{24,64}:[0-9]{4}$/.test(e.parentVersionId)),'Invalid parent version');
    check(e.parentVersionId!==e.versionId,'Cyclic self-parent');
    if(e.mergeParents!==undefined){
      check(Array.isArray(e.mergeParents)&&e.mergeParents.length<=24,'Invalid merge parents');
      check(new Set(e.mergeParents).size===e.mergeParents.length,'Duplicate merge parents');
      for(const id of e.mergeParents)
        check(typeof id==='string'&&/^[a-f0-9]{24,64}:[0-9]{4}$/.test(id)&&
          id!==e.versionId&&id!==e.parentVersionId,'Invalid merge parent ID');
    }
    check(e.op==='upsert'||e.op==='delete','Invalid operation');
    check(typeof e.eventAtUtc==='string'&&!Number.isNaN(Date.parse(e.eventAtUtc)),'Invalid event time');
    check(e.baseSha256===null||(typeof e.baseSha256==='string'&&HASH.test(e.baseSha256)),'Invalid base hash');
    if(e.op==='upsert'){
      validHash(e.sha256,'entry hash');
      check(Number.isSafeInteger(e.size)&&e.size>=0&&e.size<=MAX_FILE,'Oversized file');
      check(e.payload===`files/${String(i+1).padStart(4,'0')}.bin`,'Unexpected ZIP payload');
      check(!payloads.has(e.payload),'Duplicate ZIP payload');payloads.add(e.payload);
      total+=e.size;
    }else{
      check(e.sha256===null&&e.size===0&&e.payload===null,'Invalid deletion tombstone');
    }
  }
  check(total<=MAX_PACK,'Uncompressed package too large');
  return raw;
}
// END ORIGINAL mobileContentManifest

// BEGIN ORIGINAL mobileContentBytes
function bytes(v){return v instanceof Uint8Array?v:new Uint8Array(v instanceof ArrayBuffer?v:v.buffer,v.byteOffset||0,v.byteLength);}
function hex(v){return [...bytes(v)].map(x=>x.toString(16).padStart(2,'0')).join('');}
// END ORIGINAL mobileContentBytes

// BEGIN ORIGINAL mobileContentHash
async function sha(v){
  if(!globalThis.crypto?.subtle)throw Error('当前 Obsidian 环境无法进行 SHA-256 校验');
  const x=bytes(v),copy=new Uint8Array(x.length);copy.set(x);
  return hex(await globalThis.crypto.subtle.digest('SHA-256',copy.buffer));
}
// END ORIGINAL mobileContentHash

return {manifest,bytes,sha,MAX_MANIFEST};
})();
// BEGIN ORIGINAL mobileContentLimits
const LIMIT_ZIP=64*1024*1024;
const LIMIT_UNCOMPRESSED=100*1024*1024;
const PACKAGE_NAME=/^\d{8}T\d{9}Z__vr-[a-z0-9]{16,64}__\d{6,12}__[a-f0-9]{8}\.zip$/;
// END ORIGINAL mobileContentLimits

// BEGIN ORIGINAL mobileContentBuffer
function bytesAB(v){const b=M.bytes(v);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}
// END ORIGINAL mobileContentBuffer

class ContentReader {
constructor(groupId){this.zip=Zip;this.state={groupId};}
// BEGIN ORIGINAL checkedContentPack
  async checkedPack(raw,{filename}={}){
    const buf=M.bytes(raw);
    if(!buf.length||buf.length>LIMIT_ZIP)throw Error('ZIP 为空或超过 移动端 64 MiB 安全读取限制');
    const z=await this.zip.loadAsync(buf,{checkCRC32:false});
    const meta=z.file(VR_CONTENT_MANIFEST);
    if(!meta&&z.file(VR_LEGACY_MANIFEST))throw new VRRetiredZipError();
    if(!meta||meta._data?.uncompressedSize>M.MAX_MANIFEST)throw Error('无效的 ZIP 正文清单');
    const manifest=M.manifest(JSON.parse(await meta.async('string')),this.state.groupId);
    if(filename){
      if(!PACKAGE_NAME.test(filename))throw Error('ZIP 文件名不是 Vault Relay 正式内容包');
      const parts=filename.match(/__([^_]+)__(\d+)__([a-f0-9]{8})\.zip$/);
      if(!parts||parts[1]!==manifest.originDeviceId||Number(parts[2])!==manifest.originSeq||
         parts[3]!==manifest.packId.slice(0,8))throw Error('文件名与包内的设备、序号或 Pack ID 不一致');
    }
    const allowed=new Set([VR_CONTENT_MANIFEST,'files/']);
    let total=0;
    for(const e of manifest.entries)if(e.op==='upsert'){
      allowed.add(e.payload);
      const entry=z.file(e.payload);
      if(!entry||entry._data?.uncompressedSize!==e.size)throw Error('ZIP 文件大小与 manifest 不一致');
      total+=e.size;
    }
    if(total>LIMIT_UNCOMPRESSED)throw Error('ZIP 内容超过 移动端 100 MiB 内存保护限制');
    if(Object.keys(z.files).some(k=>!allowed.has(k)))throw Error('ZIP 有意料之外的内部路径');
    for(const e of manifest.entries)if(e.op==='upsert'){
      const payload=await z.file(e.payload).async('uint8array');
      if(payload.length!==e.size||await M.sha(payload)!==e.sha256)
        throw Error('ZIP 内文件的 SHA-256 校验失败：'+e.path);
    }
    return {manifest,zip:z,sha256:await M.sha(buf),bytes:buf.length};
  }
// END ORIGINAL checkedContentPack
}
return {...VR761Vault,read:(raw,groupId)=>new ContentReader(groupId).checkedPack(raw),isObsidianConfigPath};
})();

// 9.2.0 unchanged native engine units from 8.7.5; assembly is separate.
const OriginalBatch=(()=>{
const OBS=require("obsidian");
// BEGIN ORIGINAL batch_isObsidianConfigPath
function isObsidianConfigPath(vault,path){
  if(typeof path!=='string')return false;
  const key=rel=>rel.normalize('NFC').toLowerCase().split('/').map(part=>part.replace(/[. ]+$/,'')).join('/');
  const target=key(path);
  const config=typeof vault?.configDir==='string'?key(vault.configDir.replace(/\/+$/,'')):'';
  return ['.obsidian',config].some(dir=>dir&&(target===dir||target.startsWith(dir+'/')));
}
// END ORIGINAL batch_isObsidianConfigPath
// BEGIN ORIGINAL batch_assertVaultContentDestination
function assertVaultContentDestination(vault,path){
  if(isObsidianConfigPath(vault,path))throw Error('Obsidian 配置目录受保护，不能导入或修改：'+path);
}
// END ORIGINAL batch_assertVaultContentDestination
// BEGIN ORIGINAL batch_VR761Vault
const VR761Vault=(()=>{
  const buffer=raw=>{const b=new Uint8Array(raw);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
  function markdown(path,raw){
    if(!/\.(md|markdown)$/i.test(path))return null;
    try{const bytes=new Uint8Array(raw),value=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
      const encoded=new TextEncoder().encode(value);return encoded.length===bytes.length&&encoded.every((v,i)=>v===bytes[i])?value:null;
    }catch(_){return null;}
  }
  function indexed(vault,path){
    const file=vault.getAbstractFileByPath(path);
    if(!file||file.children)throw Error('正文已写入，但文件列表尚未更新；接收包保留，请重新审核：'+path);
    return file;
  }
  async function folders(vault,dir){
    let path='';for(const segment of dir.split('/').filter(Boolean)){
      path=path?path+'/'+segment:segment;
      const current=vault.getAbstractFileByPath(path);
      if(current){if(!current.children)throw Error('目标目录是文件：'+path);continue;}
      if(await vault.adapter.exists(path)){
        const stat=await vault.adapter.stat(path);if(stat?.type!=='folder')throw Error('目标目录不可写：'+path);
      }else await vault.createFolder(path);
    }
  }
  async function create(vault,path,raw){
    assertVaultContentDestination(vault,path);
    const parent=path.split('/').slice(0,-1).join('/');if(parent)await folders(vault,parent);
    if(await vault.adapter.exists(path))throw Error('目标刚刚出现，请重新审核：'+path);
    assertVaultContentDestination(vault,path);
    const value=markdown(path,raw);
    if(value!==null&&typeof vault.create==='function')await vault.create(path,value);
    else await vault.createBinary(path,buffer(raw));
    return indexed(vault,path);
  }
  async function modify(vault,file,raw){
    assertVaultContentDestination(vault,file.path);
    const value=markdown(file.path,raw);
    if(value!==null&&typeof vault.modify==='function')await vault.modify(file,value);
    else await vault.modifyBinary(file,buffer(raw));
    return indexed(vault,file.path);
  }
  return {create,modify,folders};
})();
// END ORIGINAL batch_VR761Vault
// BEGIN ORIGINAL batch_VR_CONTENT_MANIFEST
const VR_CONTENT_MANIFEST='vaultrelay-content.json';
// END ORIGINAL batch_VR_CONTENT_MANIFEST
// BEGIN ORIGINAL batch_VR_LEGACY_MANIFEST
const VR_LEGACY_MANIFEST='manifest.json'; // Identify obsolete archives without opening their manifest.
// END ORIGINAL batch_VR_LEGACY_MANIFEST
// BEGIN ORIGINAL batch_VRRetiredZipError
class VRRetiredZipError extends Error {
  constructor(){super('旧格式增量 ZIP 已停用，请重新生成增量包');}
}
// END ORIGINAL batch_VRRetiredZipError
// BEGIN ORIGINAL batch_vrLineDiff
function vrLineDiff(oldText,newText,limit=900){
  const a=oldText.replace(/\r\n/g,'\n').split('\n'),b=newText.replace(/\r\n/g,'\n').split('\n');
  if(a.length>limit||b.length>limit)throw Error('Text too large for inline diff');
  const n=a.length,m=b.length,dp=Array.from({length:n+1},()=>new Uint16Array(m+1));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
  const out=[];let i=0,j=0;
  while(i<n||j<m){
    if(i<n&&j<m&&a[i]===b[j]){out.push({type:'equal',a:i+1,b:j+1,text:a[i]});i++;j++;}
    else if(j<m&&(i===n||dp[i][j+1]>dp[i+1][j])){out.push({type:'add',a:null,b:j+1,text:b[j]});j++;}
    else{out.push({type:'remove',a:i+1,b:null,text:a[i]});i++;}
  }
  return out;
}
// END ORIGINAL batch_vrLineDiff
function desktop(){
// BEGIN ORIGINAL batch_VRCore
const VRCore=(()=>{const module={exports:{}};
'use strict';
const nodeCrypto=require('crypto');
const HASH=/^[a-f0-9]{64}$/;
const GROUP=/^vg-[a-z0-9]{16,40}$/;
const DEVICE=/^vr-[a-z0-9]{16,64}$/;
const PACK=/^[a-f0-9]{24,64}$/;
const MAX_ENTRIES=60;
const MAX_FILE=128*1024*1024;
const MAX_PACK=160*1024*1024;
const MAX_MANIFEST=1024*1024;
function check(ok,message){if(!ok)throw Error(message);}
// V4.0.12: two exact root directories and every descendant stay OUT of
// formal-note synchronization, on both case-sensitive and Windows vaults.
// This never deletes/moves files or changes the user's version history.
function isSyncExcludedPath(p){
  if(typeof p!=='string')return false;
  const first=p.split('/')[0].toLowerCase();
  return first==='.obsidian'||first==='vaultrelay-transfer';
}
function safePath(p){
  check(typeof p==='string'&&p.length>0&&p.length<=1024,'Invalid file path');
  check(!/[\\:\u0000-\u001f]/.test(p)&&!p.startsWith('/')&&!p.endsWith('/'),'Unsafe file path');
  const seg=p.split('/');
  check(seg.every(s=>s&&s!=='.'&&s!=='..'&&s!=='__proto__'&&s!=='constructor'&&s!=='prototype'),'Unsafe path segments');
  check(!isSyncExcludedPath(p),'Excluded sync working directory');
  // Preserve older internal/unsafe exclusions; no new rules for ordinary folders.
  check(!['.trash','.vault-relay-merge-drafts','Vault Relay 合并草稿','VaultRelay'].includes(seg[0]),'Excluded private directory');
  return p;
}
function validId(id,re,label){check(typeof id==='string'&&re.test(id),`Invalid ${label}`);return id;}
function validHash(h,label){check(typeof h==='string'&&HASH.test(h),`Invalid ${label}`);return h;}
function manifest(raw,group){
  check(raw&&typeof raw==='object'&&!Array.isArray(raw),'Invalid manifest');
  check(raw.format==='vaultrelay.content.v2','Unsupported pack format');
  validId(raw.vaultGroupId,GROUP,'group');
  if(group)check(raw.vaultGroupId===group,'Wrong Vault group');
  validId(raw.originDeviceId,DEVICE,'origin device');
  if(raw.originName!==undefined)
    check(typeof raw.originName==='string'&&raw.originName.length<=80 &&
      !/[\u0000-\u001f]/.test(raw.originName),'Invalid origin name');
  validId(raw.packId,PACK,'pack ID');
  check(Number.isSafeInteger(raw.originSeq)&&raw.originSeq>0,'Invalid sequence');
  check(typeof raw.createdAtUtc==='string'&&!Number.isNaN(Date.parse(raw.createdAtUtc)),'Invalid pack time');
  check(Array.isArray(raw.entries)&&raw.entries.length>0&&raw.entries.length<=MAX_ENTRIES,'Invalid entry count');
  const paths=new Set(),versions=new Set(),payloads=new Set();
  let total=0;
  for(let i=0;i<raw.entries.length;i++){
    const e=raw.entries[i];
    check(e&&typeof e==='object'&&!Array.isArray(e),'Invalid version entry');
    safePath(e.path);check(!paths.has(e.path),'Duplicate file path');paths.add(e.path);
    check(typeof e.versionId==='string'&&e.versionId===`${raw.packId}:${String(i+1).padStart(4,'0')}`,'Invalid version ID');
    check(!versions.has(e.versionId),'Duplicate version ID');versions.add(e.versionId);
    check(e.parentVersionId===null||(typeof e.parentVersionId==='string'&&/^[a-f0-9]{24,64}:[0-9]{4}$/.test(e.parentVersionId)),'Invalid parent version');
    check(e.parentVersionId!==e.versionId,'Cyclic self-parent');
    if(e.mergeParents!==undefined){
      check(Array.isArray(e.mergeParents)&&e.mergeParents.length<=24,'Invalid merge parents');
      check(new Set(e.mergeParents).size===e.mergeParents.length,'Duplicate merge parents');
      for(const id of e.mergeParents)
        check(typeof id==='string'&&/^[a-f0-9]{24,64}:[0-9]{4}$/.test(id)&&
          id!==e.versionId&&id!==e.parentVersionId,'Invalid merge parent ID');
    }
    check(e.op==='upsert'||e.op==='delete','Invalid operation');
    check(typeof e.eventAtUtc==='string'&&!Number.isNaN(Date.parse(e.eventAtUtc)),'Invalid event time');
    check(e.baseSha256===null||(typeof e.baseSha256==='string'&&HASH.test(e.baseSha256)),'Invalid base hash');
    if(e.op==='upsert'){
      validHash(e.sha256,'entry hash');
      check(Number.isSafeInteger(e.size)&&e.size>=0&&e.size<=MAX_FILE,'Oversized file');
      check(e.payload===`files/${String(i+1).padStart(4,'0')}.bin`,'Unexpected ZIP payload');
      check(!payloads.has(e.payload),'Duplicate ZIP payload');payloads.add(e.payload);
      total+=e.size;
    }else{
      check(e.sha256===null&&e.size===0&&e.payload===null,'Invalid deletion tombstone');
    }
  }
  check(total<=MAX_PACK,'Uncompressed package too large');
  return raw;
}
function parentsOf(v){
  return [v.parentVersionId,...(Array.isArray(v.mergeParents)?v.mergeParents:[])].filter(Boolean);
}
function heads(list){
  const unique=new Map(),warnings=[];
  for(const v of list){
    const old=unique.get(v.versionId);
    if(old){
      if(old.sha256!==v.sha256||old.op!==v.op||old.parentVersionId!==v.parentVersionId||
         JSON.stringify(old.mergeParents||[])!==JSON.stringify(v.mergeParents||[]))
        warnings.push('Duplicate version ID with different content');
    }else unique.set(v.versionId,v);
  }
  const ids=new Set(unique.keys()),consumed=new Set();
  for(const v of unique.values())for(const id of parentsOf(v))if(ids.has(id))consumed.add(id);
  const live=[...unique.values()].filter(v=>!consumed.has(v.versionId));
  const variants=new Set(live.map(v=>v.op+':'+(v.sha256||'')));
  return {head:live.length&&variants.size===1?live.slice().sort((a,b)=>a.versionId.localeCompare(b.versionId))[0]:null,
    fork:variants.size>1||(list.length>0&&live.length===0),heads:live,warnings,
    missingParents:[...new Set([...unique.values()].flatMap(v=>parentsOf(v)).filter(x=>!ids.has(x)))],
    unresolved:live.length>1};
}
function isAncestor(versionId,head,versions){
  if(!versionId||!head)return false;
  const byId=new Map(versions.map(v=>[v.versionId,v]));
  const todo=[head.versionId],seen=new Set();
  while(todo.length){
    const cur=todo.pop();
    if(cur===versionId)return true;
    if(seen.has(cur))continue;
    seen.add(cur);
    const v=byId.get(cur);
    if(v)todo.push(...parentsOf(v));
  }
  return false;
}
// Content equivalence is deliberately *narrow*: valid UTF-8 Markdown,
// optionally one leading BOM, and CRLF versus LF. Never normalize spaces,
// Unicode, metadata, Markdown markup, or attachments.
function equivalentSha(bytes,path,limit=16*1024*1024){
  if(!/\.md$/i.test(path))return null;
  const buffer=Buffer.from(bytes);
  if(buffer.length>limit)return null;
  try{
    const isBom=buffer.length>=3&&buffer[0]===239&&buffer[1]===187&&buffer[2]===191;
    const text=new TextDecoder('utf-8',{fatal:true}).decode(isBom?buffer.subarray(3):buffer);
    if(text.includes('\0'))return null;
    return nodeCrypto.createHash('sha256').update(Buffer.from(text.replace(/\r\n/g,'\n'),'utf8')).digest('hex');
  }catch(_){return null;}
}
// Strict UTF-8 analysis for read-only diagnosis and explicitly confirmed byte repair.
// A format-only classification changes ONLY CRLF/LF and a leading UTF-8 BOM.
function compareTextBytes(historical,current,limit=512*1024){
  const a=Buffer.from(historical),b=Buffer.from(current);
  if(a.length>limit||b.length>limit)return {kind:'unavailable',reason:'Text exceeds safe analysis size'};
  const inspect=(bytes)=>{
    const bom=bytes.length>=3&&bytes[0]===0xef&&bytes[1]===0xbb&&bytes[2]===0xbf;
    const text=new TextDecoder('utf-8',{fatal:true}).decode(bom?bytes.subarray(3):bytes);
    if(text.includes('\0'))throw Error('NUL bytes found in Markdown');
    const crlf=(text.match(/\r\n/g)||[]).length;
    const allLf=(text.match(/\n/g)||[]).length;
    const singleCr=(text.match(/\r(?!\n)/g)||[]).length;
    return {bytes:bytes.length,bom,crlf,lf:allLf-crlf,singleCr,text};
  };
  try{
    const x=inspect(a),y=inspect(b);
    const exact=a.equals(b);
    const normalizedSame=x.text.replace(/\r\n/g,'\n')===y.text.replace(/\r\n/g,'\n');
    const summary=(z)=>({bytes:z.bytes,bom:z.bom,crlf:z.crlf,lf:z.lf,singleCr:z.singleCr});
    return {kind:exact?'byte-identical':normalizedSame?'format-only':'text-different',
      historical:summary(x),current:summary(y),byteDelta:y.bytes-x.bytes,
      onlyNewlinesAndBom:normalizedSame&&!exact};
  }catch(err){return {kind:'unavailable',reason:String(err.message||err)};}
}
const lineDiff=vrLineDiff;
function describe(current,version){
  if(version.op==='delete')return current?'deleted-in-history':'both-absent';
  if(!current)return 'missing-local';
  return current===version.sha256?'same':'different';
}
module.exports={equivalentSha,isAncestor,parentsOf,isSyncExcludedPath,safePath,validId,validHash,manifest,heads,lineDiff,compareTextBytes,describe,HASH,GROUP,DEVICE,PACK,MAX_ENTRIES,MAX_FILE,MAX_PACK,MAX_MANIFEST};

return module.exports;})();
// END ORIGINAL batch_VRCore
// BEGIN ORIGINAL batch_VRMergeModule
const VRMergeModule=(()=>{const module={exports:{}};
'use strict';
// Merge-draft generator: conservative, three-way, line-based. No source version
// is discarded. When context cannot be matched, both full documents are shown.
const C=VRCore;

function lines(s){return s.replace(/\r\n/g,'\n').split('\n');}
function edits(base,variant){
  const diff=C.lineDiff(base,variant,900);
  const edits=[];let i=0,current=null;
  function flush(){
    if(current){current.end=i;edits.push(current);current=null;}
  }
  for(const row of diff){
    if(row.type==='equal'){flush();i++;}
    else if(row.type==='remove'){if(!current)current={start:i,add:[]};i++;}
    else if(row.type==='add'){if(!current)current={start:i,add:[]};current.add.push(row.text);}
  }
  flush();
  return edits;
}
function side(base,edits,start,end){
  let result=[],at=start;
  for(const e of edits){
    if(e.start>=end && !(e.start===end&&start===end))break;
    if(e.end<start||e.start>end)continue;
    result.push(...base.slice(at,e.start),...e.add);
    at=e.end;
  }
  result.push(...base.slice(at,end));
  return result;
}
function safeName(name){
  return String(name||'未命名终端').replace(/[\r\n<>&`\\[\\]{}*]/g,'').slice(0,64);
}
function sourceBlock(deviceName,color,contents){
  const kind=color==='blue'?'vr-blue':'vr-orange';
  const label=safeName(deviceName);
  const rows=[`<!-- VRMERGE:UNRESOLVED:${color}:START -->`,
    `> [!${kind}] ${label} 的版本（${color==='blue'?'蓝色':'橙色'}）`];
  for(const line of contents){
    rows.push('> '+line);
  }
  rows.push(`<!-- VRMERGE:UNRESOLVED:${color}:END -->`);
  return rows;
}
function generate(baseText,aText,bText,aName,bName){
  if(typeof aText!=='string'||typeof bText!=='string')throw Error('Both Markdown texts required');
  const prefix=[
    '> [!warning] Vault Relay 智能合并草稿',
    '> 蓝色来自 '+safeName(aName||'设备一')+'；橙色来自 '+safeName(bName||'设备二')+'。',
    '> 请逐段编辑，删除不需要的来源标记；确认之前不会发布正式版本。',
    ''
  ];
  if(aText===bText)return [...prefix,...lines(aText)].join('\n');
  if(baseText===null||baseText===undefined){
    return [...prefix,...sourceBlock(aName,'blue',lines(aText)),'',
      ...sourceBlock(bName,'orange',lines(bText)),''].join('\n');
  }
  try{
    const base=lines(baseText);
    const A=edits(baseText,aText),B=edits(baseText,bText);
    let output=[...prefix],index=0,ai=0,bi=0;
    while(index<=base.length && (ai<A.length||bi<B.length)){
      const start=Math.min(A[ai]?.start??Infinity,B[bi]?.start??Infinity);
      output.push(...base.slice(index,start));
      let end=start,ae=ai,be=bi,changed=true;
      while(changed){
        changed=false;
        while(ae<A.length && A[ae].start<=end){end=Math.max(end,A[ae].end);ae++;changed=true;}
        while(be<B.length && B[be].start<=end){end=Math.max(end,B[be].end);be++;changed=true;}
      }
      const av=side(base,A.slice(ai,ae),start,end),bv=side(base,B.slice(bi,be),start,end);
      if(av.join('\n')===bv.join('\n'))output.push(...av);
      else{
        output.push(...sourceBlock(aName,'blue',av),'',...sourceBlock(bName,'orange',bv),'');
      }
      index=end;ai=ae;bi=be;
    }
    output.push(...base.slice(index));
    return output.join('\n');
  }catch(err){
    return [...prefix,'> [!warning] 差异太复杂，以下完整保留两个版本，供人工编辑。','',
      ...sourceBlock(aName,'blue',lines(aText)),'',
      ...sourceBlock(bName,'orange',lines(bText)),''].join('\n');
  }
}
function unresolved(text){return /<!-- VRMERGE:UNRESOLVED:(blue|orange):(START|END) -->/.test(text);}
module.exports={generate,unresolved};

return module.exports;})();
// END ORIGINAL batch_VRMergeModule
// BEGIN ORIGINAL batch_VREngine
const VREngine=(()=>{const module={exports:{}};
'use strict';
const C=VRCore;
const VRMerge=VRMergeModule;
const nodeFs=require('fs');
const nodePath=require('path');
const nodeCrypto=require('crypto');
function sha(bytes){return nodeCrypto.createHash('sha256').update(bytes).digest('hex');}
function uid(){return nodeCrypto.randomBytes(16).toString('hex');}
function utc(clock){return new Date(clock()).toISOString();}
function stamp(clock){return utc(clock).replace(/[-:]/g,'').replace('.','').replace('Z','Z');}
function exists(p){try{return nodeFs.existsSync(p);}catch(_){return false;}}
function atomicWrite(name,bytes){
  const temp=name+'.partial-'+uid();
  nodeFs.mkdirSync(nodePath.dirname(name),{recursive:true});
  try{
    const fd=nodeFs.openSync(temp,'wx',0o600);
    try{nodeFs.writeFileSync(fd,bytes);nodeFs.fsyncSync(fd);}finally{nodeFs.closeSync(fd);}
    if(exists(name)){
      if(sha(nodeFs.readFileSync(name))!==sha(bytes))throw Error('Immutable file name collision');
      nodeFs.unlinkSync(temp);return false;
    }
    nodeFs.renameSync(temp,name);
    return true;
  }finally{if(exists(temp))nodeFs.unlinkSync(temp);}
}
function currentDigest(file){return file?sha(nodeFs.readFileSync(file)):null;}
function checkedChildDirectories(base,relative,create){
  let cursor=base;
  for(const part of relative.split(nodePath.sep).filter(Boolean)){
    cursor=nodePath.join(cursor,part);
    if(exists(cursor)){
      if(nodeFs.lstatSync(cursor).isSymbolicLink()||!nodeFs.statSync(cursor).isDirectory())throw Error('Unsafe symlink or file inside shared directory');
    }else if(create){nodeFs.mkdirSync(cursor);}
    else break;
  }
}
function assertSafeBase(vault,share){
  if(!nodePath.isAbsolute(vault)||!nodePath.isAbsolute(share))throw Error('Vault and shared folder must be absolute paths');
  if(!exists(vault)||!nodeFs.statSync(vault).isDirectory())throw Error('Vault folder does not exist');
  if(!exists(share)||!nodeFs.statSync(share).isDirectory())throw Error('Shared folder does not exist');
  const a=nodeFs.realpathSync(vault),b=nodeFs.realpathSync(share);
  const inside=(x,y)=>x===y||x.startsWith(y+nodePath.sep);
  if(inside(a,b))throw Error('共享目录不得包含知识库根目录');
  if(inside(b,a)){
    const permitted=nodePath.join(a,'VaultRelay-Transfer','internal','core');
    if(b!==permitted)throw Error('知识库内部交换区仅允许 VaultRelay-Transfer/internal/core');
    for(const relative of ['VaultRelay-Transfer',nodePath.join('VaultRelay-Transfer','internal'),nodePath.join('VaultRelay-Transfer','internal','core')]){
      const part=nodePath.join(a,relative);
      if(!exists(part)||nodeFs.lstatSync(part).isSymbolicLink()||!nodeFs.statSync(part).isDirectory())
        throw Error('交换目录缺失或包含符号链接');
    }
  }
  return {vault:a,share:b};
}
function emptyState(deviceId,groupId){
  return {schema:2,deviceId,groupId,shareRoot:'',syncEnabled:false,exitUploadContent:false,
    seq:0,messageSeq:0,known:{},processed:{},seenInfo:{},seenAck:{},acks:{},publishedAckIds:{},receivedAcks:{},
    displayName:'',groupName:'',devices:{},drafts:{},setupComplete:false,initialReviewComplete:false,
    schedule:{lastInfoAt:0,lastContentAt:0,lastAckAt:0,lastReceiveAt:0,firstPendingAt:0,lastPendingAt:0,pendingFingerprint:''},
    lastOperation:null,errors:[]};
}
class V2Engine{
  constructor({vaultPath,state,zip,persist,clock=Date.now}){
    this.vaultPath=vaultPath;this.state=state;this.zip=zip;this.persist=persist||(async()=>{});this.clock=clock;
    C.validId(state.deviceId,C.DEVICE,'device');C.validId(state.groupId,C.GROUP,'group');
    if(!zip||typeof zip.loadAsync!=='function')throw Error('ZIP implementation required');
    for(const key of ['known','processed','seenInfo','seenAck','acks','publishedAckIds','receivedAcks'])this.state[key] ||= {};
    this.state.schedule||={};this.state.errors||=[];
    this.state.devices||={};this.state.drafts||={};
    this.running=false;
  }
  bindRoot(){
    C.validId(this.state.groupId,C.GROUP,'group');
    const p=assertSafeBase(this.vaultPath,this.state.shareRoot);
    return nodePath.join(p.share,'VaultRelay',this.state.groupId);
  }
  dirs(create=false){
    const r=this.bindRoot(),d={root:r,content:nodePath.join(r,'content'),info:nodePath.join(r,'info'),ack:nodePath.join(r,'ack')};
    const share=nodeFs.realpathSync(this.state.shareRoot);
    checkedChildDirectories(share,nodePath.join('VaultRelay',this.state.groupId),create);
    for(const child of ['content','info','ack'])checkedChildDirectories(share,nodePath.join('VaultRelay',this.state.groupId,child),create);
    return d;
  }
  setRoot(raw){
    const candidate=nodePath.resolve(String(raw||'').trim());
    const roots=assertSafeBase(this.vaultPath,candidate);
    this.state.shareRoot=roots.share;return this.state.shareRoot;
  }
  setGroup(raw){
    const id=String(raw||'').trim();C.validId(id,C.GROUP,'group');
    if(id===this.state.groupId)return id; // Idempotent; preserve ACKs, sequence and known versions.
    if(id!==this.state.groupId&&Object.keys(this.state.known).length)throw Error('This Vault already has versions; use a new empty Vault to join another group');
    if(id!==this.state.groupId&&this.state.syncEnabled)throw Error('Turn synchronization OFF before switching groups');
    this.state.groupId=id;
    this.state.seq=0;this.state.messageSeq=0;
    this.state.processed={};this.state.seenInfo={};this.state.seenAck={};this.state.acks={};this.state.publishedAckIds={};this.state.receivedAcks={};
    this.state.schedule={};
  }
  resetDeviceIdentity(){
    if(this.state.syncEnabled)throw Error('Cannot change identity while automatic sync is ON');
    if(Object.keys(this.state.drafts||{}).length)
      throw Error('Finish or independently export merge drafts before changing device identity');
    // Make a fresh per-installation author identity, but retain the Vault and
    // the shared group. Existing versions remain in immutable historical ZIPs.
    this.state.deviceId=`vr-${uid()}`;
    this.state.seq=0;this.state.messageSeq=0;
    this.state.known={};this.state.processed={};this.state.seenInfo={};
    this.state.seenAck={};this.state.acks={};this.state.publishedAckIds={};
    this.state.receivedAcks={};this.state.schedule={};
    this.state.drafts={};this.state.machineChanged=false;this.state.initialReviewComplete=false;
    return this.state.deviceId;
  }
  vaultFile(rel){
    C.safePath(rel);
    assertVaultContentDestination(this.vault,rel);
    const base=nodeFs.realpathSync(this.vaultPath),candidate=nodePath.resolve(base,...rel.split('/'));
    if(!candidate.startsWith(base+nodePath.sep))throw Error('Vault path traversal');
    let cur=base;
    for(const segment of rel.split('/')){
      cur=nodePath.join(cur,segment);
      if(exists(cur)&&nodeFs.lstatSync(cur).isSymbolicLink())throw Error('Symlink paths are not allowed');
    }
    return candidate;
  }
  scanVault(){
    const root=nodeFs.realpathSync(this.vaultPath),snapshot={},privatePaths=this.v70PrivatePaths?.();let excluded=0;
    const walk=(dir,prefix)=>{
      const children=nodeFs.readdirSync(dir,{withFileTypes:true});
      for(const ent of children){
        const rel=prefix?prefix+'/'+ent.name:ent.name;
        if(/\.vrwrite-[a-f0-9]{32}$/.test(ent.name)){excluded++;continue;}
        if(C.isSyncExcludedPath(rel)||isObsidianConfigPath(this.vault,rel)||privatePaths?.has(rel.normalize('NFC').toLowerCase())){excluded++;continue;}
        try{C.safePath(rel);}catch(_){excluded++;continue;}
        if(ent.isSymbolicLink()){excluded++;continue;}
        const full=nodePath.join(dir,ent.name);
        if(ent.isDirectory())walk(full,rel);
        else if(ent.isFile()){
          const stat=nodeFs.statSync(full);
          if(stat.size>C.MAX_FILE){snapshot[rel]={error:'File exceeds 128 MiB safety limit',size:stat.size};continue;}
          snapshot[rel]={sha256:sha(nodeFs.readFileSync(full)),size:stat.size,mtime:stat.mtimeMs};
        }else excluded++;
      }
    };
    walk(root,'');return {files:snapshot,excluded};
  }
  pendingPlan(){
    const {files,excluded}=this.scanVault();const changes=[];const errors=[];
    for(const [p,f] of Object.entries(files).sort((a,b)=>a[0].localeCompare(b[0]))){
      if(C.isSyncExcludedPath(p)||this.v70Blocks?.(p))continue;
      if(f.error){errors.push({path:p,error:f.error});continue;}
      const known=this.state.known[p]||null;
      if(known&&known.op==='upsert'&&known.sha256===f.sha256)continue;
      if(known&&known.op==='upsert'&&known.equivalentSha&&/\.md$/i.test(p)){
        const localEq=C.equivalentSha(nodeFs.readFileSync(this.vaultFile(p)),p);
        if(localEq&&localEq===known.equivalentSha)continue;
      }
      changes.push({path:p,op:'upsert',sha256:f.sha256,size:f.size,mtime:f.mtime,
        baseSha256:known?.sha256||null,parentVersionId:known?.versionId||null,
        mergeParents:(known?.equivalentHeads||[]).filter(x=>x!==known.versionId)});
    }
    for(const [p,known] of Object.entries(this.state.known)){
      // A once-tracked file inside an excluded tree must NEVER become a
      // tombstone simply because scanning now skips its private directory.
      if(C.isSyncExcludedPath(p)||this.v70Blocks?.(p)||files[p]||known.op==='delete'||this.vrLocalPrivacyDeletion?.(p,known))continue;
      // A missing file has no stable filesystem mtime. Using the clock here
      // would change the plan between preview and commit and falsely reject
      // a legitimate delete. The actual event timestamp is set at commit.
      changes.push({path:p,op:'delete',sha256:null,size:0,mtime:0,
        baseSha256:known.sha256||null,parentVersionId:known.versionId||null});
    }
    changes.sort((a,b)=>a.path.localeCompare(b.path));
    return {changes,errors,excluded,totalFiles:Object.keys(files).length,
      upserts:changes.filter(x=>x.op==='upsert').length,deletions:changes.filter(x=>x.op==='delete').length};
  }
  schedulePending(plan){
    const s=this.state.schedule,fp=sha(Buffer.from(JSON.stringify(plan.changes.map(x=>[x.path,x.op,x.sha256]))));
    if(!plan.changes.length){s.firstPendingAt=0;s.lastPendingAt=0;s.pendingFingerprint='';return;}
    if(fp!==s.pendingFingerprint){if(!s.firstPendingAt)s.firstPendingAt=this.clock();s.lastPendingAt=this.clock();s.pendingFingerprint=fp;}
  }
  async readPack(file,verify=true){
    if(nodeFs.statSync(file).size>C.MAX_PACK+8*1024*1024)throw Error('Oversized ZIP on disk');
    const bytes=nodeFs.readFileSync(file);
    const z=await this.zip.loadAsync(bytes,{checkCRC32:false});
    const mf=z.file(VR_CONTENT_MANIFEST);
    if(!mf&&z.file(VR_LEGACY_MANIFEST))throw new VRRetiredZipError();
    if(!mf||!mf._data||mf._data.uncompressedSize>C.MAX_MANIFEST)throw Error('Invalid manifest entry size');
    const manifest=C.manifest(JSON.parse(await mf.async('string')),this.state.groupId);
    const allowed=new Set([VR_CONTENT_MANIFEST,'files/']);
    for(const e of manifest.entries){
      if(e.op==='upsert'){
        allowed.add(e.payload);
        const zipped=z.file(e.payload);
        if(!zipped||!zipped._data||zipped._data.uncompressedSize!==e.size)throw Error('Unexpected ZIP payload size');
      }
    }
    if(Object.keys(z.files).some(name=>!allowed.has(name)))throw Error('Unexpected ZIP member');
    if(verify){
      for(const e of manifest.entries)if(e.op==='upsert'){
        const data=await z.file(e.payload).async('nodebuffer');
        if(data.length!==e.size||sha(data)!==e.sha256)throw Error('Payload hash does not match manifest');
      }
    }
    return {manifest,zip:z,sha256:sha(bytes),bytes:bytes.length};
  }
  async scanCatalog(){
    const dir=this.dirs(false).content;
    const result={packages:[],byPath:{},warnings:[],count:0};
    if(!exists(dir))return result;
    const names=nodeFs.readdirSync(dir).filter(n=>/^\d{8}T\d{9}Z__vr-[a-z0-9]{16,64}__\d{6,12}__[a-f0-9]{8}\.zip$/.test(n)).sort();
    if(names.length>50000)throw Error('Too many ZIPs; indexing limit reached');
    for(const name of names){
      const f=nodePath.join(dir,name);
      try{
        if(nodeFs.lstatSync(f).isSymbolicLink())throw Error('Symlinked ZIP is not allowed');
        const rec=await this.readPack(f,true);
        const parts=name.match(/^\d{8}T\d{9}Z__(vr-[a-z0-9]{16,64})__(\d{6,12})__[a-f0-9]{8}\.zip$/);
        if(!parts||parts[1]!==rec.manifest.originDeviceId||Number(parts[2])!==rec.manifest.originSeq)throw Error('Filename and manifest origin/sequence disagree');
        result.count++;
        const info={name,path:f,packId:rec.manifest.packId,createdAtUtc:rec.manifest.createdAtUtc,
          originDeviceId:rec.manifest.originDeviceId,originSeq:rec.manifest.originSeq,sha256:rec.sha256,size:rec.bytes,
          entryCount:rec.manifest.entries.length};
        result.packages.push(info);
        for(const entry of rec.manifest.entries){
          if(C.isSyncExcludedPath(entry.path)||isObsidianConfigPath(this.vault,entry.path))continue;
          (result.byPath[entry.path] ||= []).push({...entry,packId:info.packId,packPath:f,packName:name,
            packSha256:info.sha256,originDeviceId:info.originDeviceId,
            originName:rec.manifest.originName||this.state.devices?.[info.originDeviceId]?.name||info.originDeviceId,
            createdAtUtc:info.createdAtUtc});
        }
      }catch(e){if(!(e instanceof VRRetiredZipError))result.warnings.push({file:name,error:String(e.message||e)});}
    }
    // ZIPs with unexpected names are never treated as verified content.
    const all=nodeFs.readdirSync(dir).filter(n=>n.endsWith('.zip'));
    for(const n of all)if(!names.includes(n))result.warnings.push({file:n,error:'Unrecognized ZIP filename'});
    return result;
  }
  async reconcileSelf(){
    const cat=await this.scanCatalog();
    let recovered=0;
    for(const [p,versions] of Object.entries(cat.byPath)){
      const mine=versions.filter(v=>v.originDeviceId===this.state.deviceId);
      for(const v of mine){
        const seq=cat.packages.find(x=>x.packId===v.packId)?.originSeq||0;
        this.state.seq=Math.max(this.state.seq,seq);
      }
      const h=C.heads(versions),last=h.head,known=this.state.known[p]||null;
      if(!last||last.originDeviceId!==this.state.deviceId)continue;
      const live=this.scanLocalOne(p);
      if(!((last.op==='upsert'&&live===last.sha256)||(last.op==='delete'&&!live)))continue;
      if(known?.versionId===last.versionId)continue;
      if(!known || last.parentVersionId===known.versionId){
        this.state.known[p]={op:last.op,sha256:last.sha256,versionId:last.versionId,at:last.eventAtUtc};
        recovered++;
      }
    }
    if(recovered)await this.persist();
    return {recovered,warnings:cat.warnings};
  }
  scanLocalOne(p){const full=this.vaultFile(p);return exists(full)?currentDigest(full):null;}
  async backup(options={}){
    if(this.backingUp)throw Error('Backup already running');
    this.backingUp=true;
    try{return await this.performBackup(options);}finally{this.backingUp=false;}
  }
  async performBackup({plan,allowDeletes=false,skipPaths=[]}={}){
    const now=this.pendingPlan();
    if(plan&&sha(Buffer.from(JSON.stringify(plan.changes)))!==sha(Buffer.from(JSON.stringify(now.changes))))
      throw Error('Local files changed after preview; please preview again');
    if(now.errors.length)throw Error(`${now.errors.length} oversized/unreadable files; backup cannot be reported complete`);
    if(now.deletions&&!allowDeletes){
      // Upserts still proceed, but deletion tombstones require explicit confirmation.
    }
    const omitted=new Set(skipPaths);
    const pending=now.changes.filter(e=>(allowDeletes||e.op!=='delete')&&!omitted.has(e.path));
    if(pending.length)this.dirs(true);
    if(!pending.length)return {written:0,files:0,skippedDeletes:now.deletions,errors:[]};
    const groups=[];let current=[],bytes=0;
    for(const entry of pending){
      if(current.length&&(current.length>=40||bytes+entry.size>32*1024*1024)){
        groups.push(current);current=[];bytes=0;
      }
      current.push(entry);bytes+=entry.size;
      if(current.length===1&&bytes>32*1024*1024){groups.push(current);current=[];bytes=0;}
    }
    if(current.length)groups.push(current);
    const summary={written:0,files:0,skippedDeletes:allowDeletes?0:now.deletions,errors:[],packages:[]};
    for(const group of groups){
      const seq=this.state.seq+1,packId=uid(),zip=new this.zip(),entries=[];
      for(const x of group){
        const index=entries.length+1,number=String(index).padStart(4,'0');
        const e={path:x.path,versionId:`${packId}:${number}`,parentVersionId:x.parentVersionId,
          mergeParents:x.mergeParents||[],op:x.op,
          eventAtUtc:new Date(x.mtime||this.clock()).toISOString(),baseSha256:x.baseSha256,
          sha256:x.op==='delete'?null:x.sha256,size:x.size,payload:x.op==='delete'?null:`files/${number}.bin`};
        if(x.op==='upsert'){
          const buf=nodeFs.readFileSync(this.vaultFile(x.path));
          if(buf.length!==x.size||sha(buf)!==x.sha256)throw Error('File changed during backup: '+x.path);
          zip.file(e.payload,buf,{binary:true,compression:'DEFLATE',compressionOptions:{level:3}});
        }entries.push(e);
      }
      const manifest={format:'vaultrelay.content.v2',vaultGroupId:this.state.groupId,packId,
        originDeviceId:this.state.deviceId,originName:this.state.displayName||this.state.deviceId,
        originSeq:seq,createdAtUtc:utc(this.clock),entries};
      C.manifest(manifest,this.state.groupId);
      zip.file(VR_CONTENT_MANIFEST,JSON.stringify(manifest,null,2));
      const bytes=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:3}});
      if(bytes.length>C.MAX_PACK)throw Error('ZIP exceeds safe size');
      const name=`${stamp(this.clock)}__${this.state.deviceId}__${String(seq).padStart(8,'0')}__${packId.slice(0,8)}.zip`;
      const dest=nodePath.join(this.dirs(true).content,name);
      atomicWrite(dest,bytes);
      const reread=await this.readPack(dest,true);
      if(reread.manifest.packId!==packId)throw Error('Written pack verification failed');
      this.state.seq=seq;
      for(const e of entries)this.state.known[e.path]={op:e.op,sha256:e.sha256,
        equivalentSha:e.op==='upsert'?C.equivalentSha(nodeFs.readFileSync(this.vaultFile(e.path)),e.path):null,
        versionId:e.versionId,at:e.eventAtUtc};
      this.state.schedule.lastContentAt=this.clock();
      this.state.lastOperation={kind:'backup',at:this.clock(),fileCount:entries.length,zip:name,localOnly:true};
      await this.persist();
      summary.written++;summary.files+=entries.length;summary.packages.push(name);
    }
    this.schedulePending(this.pendingPlan());await this.persist();
    return summary;
  }
  async latestPlan(){
    const catalog=await this.scanCatalog(),{files:local}=this.scanVault();
    const items=[];
    for(const [p,versions] of Object.entries(catalog.byPath).sort((a,b)=>a[0].localeCompare(b[0]))){
      if(C.isSyncExcludedPath(p)||this.v70Blocks?.(p))continue; // historical paths are not restored
      const h=C.heads(versions);
      if(h.warnings.length)catalog.warnings.push(...h.warnings.map(error=>({file:p,error})));
      // Parallel heads with provably identical Markdown content are logically
      // equivalent. Do not manufacture a user-visible conflict. Preserve ALL
      // parent IDs so the next real edit joins the version graph.
      let equivalentHeads=false,head=null;
      if(h.heads.length>1&&!h.warnings.length&&!h.missingParents.length&&
        h.heads.every(v=>v.op==='upsert')){
        const ordered=h.heads.slice().sort((a,b)=>a.versionId.localeCompare(b.versionId));
        if(ordered.every(v=>v.sha256===ordered[0].sha256)){
          equivalentHeads=true;head=ordered[0];
        }else if(/\.md$/i.test(p)&&ordered.length<=24&&
           ordered.every(v=>v.size<=16*1024*1024)){
          try{
            const equivalents=await Promise.all(ordered.map(async v=>
              C.equivalentSha(await this.payload(v),p)));
            if(equivalents[0]!==null&&equivalents.every(v=>v===equivalents[0])){
              equivalentHeads=true;head=ordered[0];
            }
          }catch(_){/* Any unreadable source must stay a fork, never equal. */}
        }
      }
      if((h.fork&&!equivalentHeads)||h.warnings.length||h.missingParents.length){
        items.push({path:p,status:'fork',heads:h.heads.map(v=>v.versionId),versions:h.heads,
          localHash:local[p]?.sha256||null,missingParents:h.missingParents});
        continue;
      }
      if(!head)head=h.head;
      if(!head)continue;
      const v=head,here=local[p]?.sha256||null,known=this.state.known[p];
      const equivalentHeadIds=equivalentHeads?h.heads.map(x=>x.versionId).sort():null;
      let status='same',formatAnalysis=null,equivalentHash=null;
      if(local[p]?.error)status='local-error';
      else if(v.op==='delete'){
        const recovery=this.state.authorizedRestores?.[p];
        const keep=this.state.deletionDecisions?.[p];
        status=!here?'absent':
          (recovery?.parentVersionId===v.versionId &&
           recovery?.sha256===here && known?.op==='delete' &&
           known.versionId===v.versionId)?'local-update':
          (keep?.versionId===v.versionId && keep?.localSha256===here &&
           known?.op==='upsert' && known.versionId===v.parentVersionId)?'delete-kept':
          (known?.op==='upsert'&&known.sha256===here&&
           known.versionId===v.parentVersionId)?'delete-review':'conflict';
      }
      else if(!here){
        // Missing after a version was already accepted/published locally is a
        // deletion intention candidate, never an instruction to restore it.
        // If the head advanced meanwhile, keep a conflict rather than deleting.
        status=known?.op==='upsert'
          ? (known.versionId===v.versionId?'local-deleted':'conflict')
          : 'create';
      }
      else if(here===v.sha256)status='same';
      else{
        // First SHA is an exact byte hash; second SHA normalizes only BOM and
        // CRLF/LF for valid UTF-8 Markdown. Equivalent files stay untouched.
        if(/\.md$/i.test(p) && v.size<=16*1024*1024 && local[p]?.size<=16*1024*1024){
          try{
            const cloud=await this.payload(v),live=nodeFs.readFileSync(this.vaultFile(p));
            const a=C.equivalentSha(cloud,p),b=C.equivalentSha(live,p);
            if(a!==null&&a===b){
              status='equivalent';equivalentHash=a;
              if(cloud.length<=512*1024&&live.length<=512*1024)
                formatAnalysis=C.compareTextBytes(cloud,live);
            }
          }catch(_){/* never treat missing or corrupt source as equivalent */}
        }
        if(status!=='equivalent'){
          const localIsKnown=known?.sha256===here||
            (known?.equivalentSha&&
             C.equivalentSha(nodeFs.readFileSync(this.vaultFile(p)),p)===known.equivalentSha);
          const isCurrentHead=known?.versionId===v.versionId||
            (equivalentHeadIds||[]).includes(known?.versionId);
          status=localIsKnown&&C.isAncestor(known?.versionId,v,versions)
            &&!isCurrentHead?'safe-update':
            isCurrentHead?'local-update':'conflict';
        }
      }
      items.push({path:p,status,localHash:here,version:v,
        equivalentHeadIds,formatAnalysis,equivalentHash,missingParents:h.missingParents});
    }
    const counts=Object.fromEntries(
      ['create','safe-update','same','equivalent','local-update','local-deleted','delete-review','delete-kept','conflict','fork','absent','local-error']
        .map(k=>[k,items.filter(e=>e.status===k).length]));
    counts.byteSame=counts.same;
    counts.same+=counts.equivalent; // user-facing count includes format equivalence
    counts.formatOnly=counts.equivalent;
    return {items,catalog,at:this.clock(),counts};
  }
  async previewUpload(){
    const plan=await (this._v605BaseLatest||this.latestPlan.bind(this))(),byPath=Object.create(null);
    for(const item of plan.items)byPath[item.path]=item;
    const local=this.scanVault(),ready=[],blocked=[],unchanged=[],republishable=[],deletions=[],errors=[];
    for(const [path,file] of Object.entries(local.files))
      if(file.error)errors.push({path,error:file.error});
    for(const item of plan.items){
      if(item.status!=='local-deleted'||C.isSyncExcludedPath(item.path)||this.vrLocalPrivacyDeletion?.(item.path,this.state.known[item.path]))continue;
      const known=this.state.known[item.path],head=item.version;
      if(!known||known.op!=='upsert'||!head||known.versionId!==head.versionId||head.op!=='upsert')continue;
      deletions.push({path:item.path,op:'delete',size:0,sha256:null,
        parentVersionId:known.versionId,baseSha256:known.sha256});
    }
    for(const [path,file] of Object.entries(local.files).sort((a,b)=>a[0].localeCompare(b[0]))){
      if(C.isSyncExcludedPath(path)||file.error)continue;
      const remote=byPath[path],known=this.state.known[path];
      if(!remote){
        if(known){
          if(known.op==='upsert'&&known.sha256===file.sha256){unchanged.push(path);continue;}
          blocked.push({path,reason:'已记录旧版本，但本机交换区缺少历史 ZIP；先导入群组历史'});continue;
        }
        ready.push({path,...file,parentVersionId:null,baseSha256:null});continue;
      }
      if(['same','equivalent'].includes(remote.status)){
        unchanged.push(path);
        if(remote.version?.op==='upsert'&&remote.localHash===file.sha256)
          republishable.push({path,sha256:file.sha256,versionId:remote.version.versionId});
        continue;
      }
      if(remote.status==='local-update'&&known?.versionId===remote.version?.versionId){
        if(known.op==='delete'){
          const authority=this.state.authorizedRestores?.[path];
          if(authority?.parentVersionId!==known.versionId||authority.sha256!==file.sha256){
            blocked.push({path,reason:'恢复版本缺少本机明确授权或文件已变化'});continue;
          }
        }
        ready.push({path,...file,parentVersionId:known.versionId,baseSha256:known.sha256});continue;
      }
      blocked.push({path,reason:`状态 ${remote.status}：禁止自动发布，以免覆盖分叉历史`});
    }
    deletions.sort((a,b)=>a.path.localeCompare(b.path));
    return {ready,blocked,unchanged,republishable,deletions,errors,
      catalogWarnings:plan.catalog.warnings,catalogCount:plan.catalog.count,
      fingerprint:JSON.stringify({
        upserts:ready.map(x=>[x.path,x.sha256,x.parentVersionId,x.baseSha256]),
        same:republishable.map(x=>[x.path,x.sha256,x.versionId]),
        deletes:deletions.map(x=>[x.path,x.parentVersionId,x.baseSha256])
      })};
  }
  async adoptEqualVersions(preview){
    let adopted=0;
    for(const item of preview.items){
      if(!['same','equivalent'].includes(item.status)||!item.version||item.version.op!=='upsert')continue;
      const v=item.version;
      const before=this.state.known[item.path];
      const equivalentSha=item.status==='equivalent'?item.equivalentHash:
        C.equivalentSha(nodeFs.readFileSync(this.vaultFile(item.path)),item.path);
      const newState={op:'upsert',sha256:v.sha256,versionId:v.versionId,
        equivalentHeads:item.equivalentHeadIds||null,
        at:v.eventAtUtc,equivalentSha,localSha:item.localHash};
      if(JSON.stringify(before)!==JSON.stringify(newState)){
        this.state.known[item.path]=newState;adopted++;
      }
      // This device has verified that it already possesses the received
      // version (perhaps with different CRLF/BOM bytes). It may acknowledge
      // that fact without pretending byte identity.
      if(v.originDeviceId!==this.state.deviceId){
        const outcome=item.status==='equivalent'?'equivalent':'same';
        const key=this.state.groupId+'|'+v.originDeviceId+'|'+v.versionId+'|'+(v.sha256||'delete');
        const ackId=sha(Buffer.from(key+'|'+outcome+'|'+this.state.deviceId));
        this.state.acks[ackId]={format:'vaultrelay.ack.v2',ackId,
          vaultGroupId:this.state.groupId,fromDeviceId:this.state.deviceId,toDeviceId:v.originDeviceId,
          packId:v.packId,versionId:v.versionId,path:v.path,contentSha256:v.sha256,outcome,
          equivalentSha256:item.status==='equivalent'?equivalentSha:null,
          localOriginalSha256:item.status==='equivalent'?item.localHash:null,
          createdAtUtc:utc(this.clock)};
        this.state.processed[key]={outcome,at:this.clock()};
      }
    }
    if(adopted)await this.persist();
    return adopted;
  }
  // A new device can contribute independent differences, but only after the
  // user explicitly authorizes uploading those branches. Automatic background
  // synchronization never publishes unreviewed conflicts.
  async safeUpload({allowFirstJoinBranches=false,allowDeletes=false,onlyDeletions=false,
    selectedPaths=null,expectedFingerprint=null,republishSame=false}={}){
    if(onlyDeletions&&!allowDeletes)throw Error('发布删除版本需要单独确认');
    const uploadPreview=await this.previewUpload();
    if(expectedFingerprint&&uploadPreview.fingerprint!==expectedFingerprint)
      throw Error('本机文件或历史发生变化，请重新扫描');
    let selected=null;
    if(selectedPaths!==null){
      if(!Array.isArray(selectedPaths)||!selectedPaths.length||selectedPaths.length>20000||
         new Set(selectedPaths).size!==selectedPaths.length)throw Error('本次类别没有有效候选文件');
      const eligible=new Set((onlyDeletions?uploadPreview.deletions:uploadPreview.ready).map(x=>x.path));
      if(republishSame&&!onlyDeletions)for(const item of uploadPreview.republishable)eligible.add(item.path);
      const branchPaths=new Set(allowFirstJoinBranches?(await (this._v605BaseLatest||this.latestPlan.bind(this))()).items
        .filter(x=>['conflict','fork'].includes(x.status)&&x.localHash&&!this.state.known[x.path]&&!x.missingParents?.length)
        .map(x=>x.path):[]);
      if(selectedPaths.some(path=>!eligible.has(path)&&!branchPaths.has(path)))throw Error('所选路径已不属于本次扫描候选，请重新预览');
      selected=new Set(selectedPaths);
    }
    const preview=await (this._v605BaseLatest||this.latestPlan.bind(this))();
    if(preview.catalog.warnings.length)throw Error('Historical ZIP warnings; resolve them before uploading');
    await this.adoptEqualVersions(preview);
    // When a real edit follows several byte-different but content-equivalent
    // heads, publish one descendant referencing every equal head. Preserve
    // the local content's verified common equivalent hash.
    for(const item of preview.items){
      if(item.status!=='local-update'||!item.equivalentHeadIds?.length)continue;
      const known=this.state.known[item.path];
      if(!known||!item.equivalentHeadIds.includes(known.versionId))continue;
      const canonical=item.version;
      known.versionId=canonical.versionId;
      known.sha256=canonical.sha256;
      known.equivalentHeads=item.equivalentHeadIds;
      known.equivalentSha=C.equivalentSha(await this.payload(canonical),item.path);
    }
    const skipPaths=new Set();
    const branches=[];
    const known=this.state.known;
    for(const item of preview.items){
      const v=item.version;
      if(['fork','local-error','safe-update','delete-review','equivalent','same'].includes(item.status)){
        skipPaths.add(item.path);
        if(item.status==='fork'&&allowFirstJoinBranches&&!known[item.path]&&
           item.localHash&&!item.missingParents?.length&&(!selected||selected.has(item.path)))
          branches.push(item);
        continue;
      }
      if(item.status==='conflict'){
        // A current edit is a safe successor only if this device actually
        // previously accepted the head it is editing.
        if(known[item.path]?.versionId===v?.versionId)continue;
        skipPaths.add(item.path);
        if(allowFirstJoinBranches&&!known[item.path]&&item.localHash&&v?.op==='upsert'&&(!selected||selected.has(item.path)))
          branches.push(item);
      }
    }
    const sameParts=[];
    if(republishSame&&selected&&!onlyDeletions){
      for(const entry of uploadPreview.republishable){
        if(!selected.has(entry.path))continue;
        const item=preview.items.find(candidate=>candidate.path===entry.path);
        const known=this.state.known[entry.path],head=item?.version;
        const bytes=nodeFs.readFileSync(this.vaultFile(entry.path));
        if(!['same','equivalent'].includes(item?.status)||head?.versionId!==entry.versionId||
           known?.versionId!==entry.versionId||sha(bytes)!==entry.sha256)
          throw Error('已一致文件在预览后发生变化：'+entry.path);
        sameParts.push({path:entry.path,bytes,parentVersionId:head.versionId,baseSha256:head.sha256,
          mergeParents:(item.equivalentHeadIds||[]).filter(id=>id!==head.versionId)});
      }
    }
    const plan=this.pendingPlan();
    if(onlyDeletions){
      for(const entry of plan.changes)if(entry.op!=='delete'||selected&&!selected.has(entry.path))skipPaths.add(entry.path);
    }else if(selected){
      for(const entry of plan.changes)if(!selected.has(entry.path))skipPaths.add(entry.path);
    }else{
    }
    const summary=await this.backup({plan,allowDeletes,skipPaths:[...skipPaths]});
    for(let start=0;start<sameParts.length;){
      const batch=[];let size=0;
      while(start<sameParts.length&&batch.length<30){
        const next=sameParts[start];
        if(batch.length&&size+next.bytes.length>8*1024*1024)break;
        if(this.scanLocalOne(next.path)!==sha(next.bytes)||this.state.known[next.path]?.versionId!==next.parentVersionId)
          throw Error('已一致文件在打包前发生变化：'+next.path);
        batch.push(next);size+=next.bytes.length;start++;
      }
      const published=await this.publishVersions(batch,{kind:'manual-republish'});
      (summary.packages ||= []).push(published.pack);
    }
    const branchResults=[];
    for(const item of branches){
      const staged=await this.publishLocalBranch(item);
      if(staged?.pack)branchResults.push(staged);
    }
    // Even when all local files are equivalent and no content ZIP is
    // needed, a deliberate manual upload publishes this device's info and
    // acknowledgements for remote versions it has verified.
    this.writeInfoSync(true,true);
    await this.publishAck(true);
    this.state.initialReviewComplete=true; // explicit reviewed manual upload
    await this.persist();
    return {...summary,adopted:preview.counts.same,skipped:skipPaths.size,
      conflicting:preview.counts.conflict+preview.counts.fork,
      branches:branchResults.length,branchResults};
  }
  async publishLocalBranch(item){
    if(!item||!['conflict','fork'].includes(item.status)||!item.localHash)
      throw Error('A current verified conflict or fork is required');
    if(this.state.known[item.path])
      throw Error('Only previously untracked first-join files can create an independent root branch');
    const latest=await (this._v605BaseLatest||this.latestPlan.bind(this))(),candidate=latest.items.find(x=>x.path===item.path);
    if(!candidate||candidate.status!==item.status||candidate.localHash!==item.localHash)
      throw Error('Conflict changed; recheck before first-join upload');
    if(item.status==='conflict'&&
      (candidate.version?.versionId!==item.version?.versionId||!item.version))
      throw Error('Chosen shared version changed');
    if(item.status==='fork'){
      if(item.missingParents?.length||candidate.missingParents?.length)
        throw Error('Remote fork has incomplete version history');
      const before=(item.heads||[]).slice().sort().join('|');
      const after=(candidate.heads||[]).slice().sort().join('|');
      if(before!==after)throw Error('The remote fork changed during staging');
    }
    const data=nodeFs.readFileSync(this.vaultFile(item.path));
    if(sha(data)!==item.localHash)throw Error('Local file changed during first-join upload');
    // A device with the same content as any already stored head does not
    // need to upload its own duplicate, even if other heads remain divergent.
    const heads=item.status==='fork'?candidate.versions||[]:[candidate.version];
    const localEq=C.equivalentSha(data,item.path);
    for(const v of heads){
      if(v.op!=='upsert')continue;
      let matched=v.sha256===item.localHash;
      if(!matched&&localEq){
        const remote=await this.payload(v);
        matched=C.equivalentSha(remote,item.path)===localEq;
      }
      if(matched){
        this.state.known[item.path]={op:'upsert',sha256:v.sha256,
          equivalentSha:localEq,localSha:item.localHash,
          versionId:v.versionId,at:v.eventAtUtc};
        await this.persist();
        return {alreadyExists:true,versionId:v.versionId};
      }
    }
    return this.publishVersions([{path:item.path,bytes:data,parentVersionId:null,
      baseSha256:null,mergeParents:[]}],{kind:'first-join-branch'});
  }
  async publishVersions(parts,{kind='manual-merge'}={}){
    if(this.publishing)throw Error('Version publication already in progress');
    this.publishing=true;
    try{
      const current=await this.scanCatalog();
      if(current.warnings.length)throw Error('Historical catalog contains damaged or unverified ZIPs');
      if(!parts.length||parts.length>40)throw Error('Invalid publication size');
      const paths=new Set();
      for(const item of parts){
        C.safePath(item.path);
        if(paths.has(item.path))throw Error('Duplicate published path');
        paths.add(item.path);
        if(!Buffer.isBuffer(item.bytes)||item.bytes.length>C.MAX_FILE)
          throw Error('File exceeds allowed publication size');
        if(item.parentVersionId&&
           !current.byPath[item.path]?.some(v=>v.versionId===item.parentVersionId))
          throw Error('Chosen parent version is missing');
      }
      const seq=Math.max(this.state.seq||0,
        ...current.packages.filter(x=>x.originDeviceId===this.state.deviceId).map(x=>x.originSeq))+1;
      const packId=uid(),zip=new this.zip(),entries=[];
      for(const item of parts){
        const n=String(entries.length+1).padStart(4,'0');
        const e={path:item.path,versionId:`${packId}:${n}`,parentVersionId:item.parentVersionId||null,
          mergeParents:item.mergeParents||[],op:'upsert',eventAtUtc:utc(this.clock),
          baseSha256:item.baseSha256||null,sha256:sha(item.bytes),size:item.bytes.length,
          payload:`files/${n}.bin`};
        zip.file(e.payload,item.bytes,{binary:true,compression:'DEFLATE',compressionOptions:{level:3}});
        entries.push(e);
      }
      const manifest={format:'vaultrelay.content.v2',vaultGroupId:this.state.groupId,packId,
        originDeviceId:this.state.deviceId,originName:this.state.displayName||this.state.deviceId,
        originSeq:seq,createdAtUtc:utc(this.clock),entries};
      C.manifest(manifest,this.state.groupId);
      zip.file(VR_CONTENT_MANIFEST,JSON.stringify(manifest,null,2));
      const bytes=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:3}});
      if(bytes.length>C.MAX_PACK)throw Error('Published ZIP too large');
      const name=`${stamp(this.clock)}__${this.state.deviceId}__${String(seq).padStart(8,'0')}__${packId.slice(0,8)}.zip`;
      const dest=nodePath.join(this.dirs(true).content,name);
      atomicWrite(dest,bytes);
      const verified=await this.readPack(dest,true);
      if(verified.manifest.packId!==packId)throw Error('Written ZIP did not verify');
      this.state.seq=seq;
      for(const e of entries){
        this.state.known[e.path]={op:'upsert',sha256:e.sha256,
          equivalentSha:C.equivalentSha(parts.find(x=>x.path===e.path).bytes,e.path),
          versionId:e.versionId,at:e.eventAtUtc};
        if(this.state.authorizedRestores?.[e.path])delete this.state.authorizedRestores[e.path];
      }
      this.state.lastOperation={kind,at:this.clock(),zip:name,paths:[...paths]};
      this.state.schedule.lastContentAt=this.clock();
      await this.persist();
      return {pack:name,entries};
    }finally{this.publishing=false;}
  }
  privateBackup(p){
    const source=this.vaultFile(p);if(!exists(source))return null;
    const backupDir=nodePath.join(this.vaultPath,'VaultRelay-Transfer','recovery','backups');
    checkedChildDirectories(nodeFs.realpathSync(this.vaultPath),nodePath.join('VaultRelay-Transfer','recovery','backups'),true);
    const name=`${this.clock()}-${sha(Buffer.from(p)).slice(0,16)}-${uid().slice(0,8)}.bin`;
    const dest=nodePath.join(backupDir,name);
    atomicWrite(dest,nodeFs.readFileSync(source));return dest;
  }
  writeVault(p,bytes,expected){
    const file=this.vaultFile(p),current=currentDigest(exists(file)?file:null);
    if(current!==expected)throw Error('Local file changed during download: '+p);
    const backupPath=current!==null?this.privateBackup(p):null;
    nodeFs.mkdirSync(nodePath.dirname(file),{recursive:true});
    const stage=file+'.vrwrite-'+uid();
    atomicWrite(stage,bytes);
    try{
      if(currentDigest(exists(file)?file:null)!==expected)throw Error('Local file changed during write: '+p);
      nodeFs.renameSync(stage,file);
    }finally{
      if(exists(stage))nodeFs.unlinkSync(stage);
    }
    if(sha(nodeFs.readFileSync(file))!==sha(bytes))throw Error('Local write verification failed');
    return {backupPath,sha256:sha(bytes)};
  }
  async payload(v){
    const rec=await this.readPack(v.packPath,true);
    const e=rec.manifest.entries.find(e=>e.versionId===v.versionId&&e.path===v.path);
    if(!e||e.op!=='upsert'||e.sha256!==v.sha256)throw Error('Historical version missing or invalid');
    const bytes=await rec.zip.file(e.payload).async('nodebuffer');
    if(sha(bytes)!==e.sha256)throw Error('Historical file hash mismatch');
    return bytes;
  }
  async writeImported(path,bytes,expected){
    if(!this.vault)return this.writeVault(path,bytes,expected);
    const target=this.vaultFile(path),current=currentDigest(exists(target)?target:null);
    if(current!==expected)throw Error('Local file changed during download: '+path);
    const backupPath=current!==null?this.privateBackup(path):null;
    const file=this.vault.getAbstractFileByPath(path);
    if(current===null)await VR761Vault.create(this.vault,path,bytes);
    else{
      if(!file||file.children)throw Error('文件列表尚未就绪，请重新审核：'+path);
      if(currentDigest(target)!==expected)throw Error('Local file changed during write: '+path);
      await VR761Vault.modify(this.vault,file,bytes);
    }
    if(sha(nodeFs.readFileSync(target))!==sha(bytes))throw Error('Local write verification failed');
    return {backupPath,sha256:sha(bytes)};
  }
  async applyPlan(preview,{auto=false,allowDeletes=false}={}){
    const latest=await this.latestPlan();
    if(latest.catalog.warnings.length)
      throw Error('Remote history has damaged or incomplete ZIPs; download safely blocked');
    // Re-check latest catalog and all affected local hashes; prevent stale plan writes.
    if(JSON.stringify(latest.items.map(x=>[x.path,x.status,x.version?.versionId,
        x.version?.sha256,x.version?.packSha256,x.localHash,x.equivalentHeadIds,x.heads]))!==
      JSON.stringify(preview.items.map(x=>[x.path,x.status,x.version?.versionId,
        x.version?.sha256,x.version?.packSha256,x.localHash,x.equivalentHeadIds,x.heads])))
      throw Error('Download preview is stale. Run the preview again.');
    const counts={created:0,updated:0,equal:0,conflicts:0,deletions:0,skipped:0,createdPaths:[],updatedPaths:[],skippedPaths:[],errors:[],undoRecords:[]};
    for(const item of latest.items){
      if(C.isSyncExcludedPath(item.path)||C.isSyncExcludedPath(item.version?.path)){
        counts.skipped++;continue; // no write, no delete, no ACK for protected dirs
      }
      if(!item.version){counts.conflicts++;continue;}
      const v=item.version;
      if(auto&&v.originDeviceId===this.state.deviceId){counts.skipped++;continue;}
      const key=this.state.groupId+'|'+v.originDeviceId+'|'+v.versionId+'|'+(v.sha256||'delete');
      let outcome='skipped';
      try{
        assertVaultContentDestination(this.vault,item.path);
        assertVaultContentDestination(this.vault,v.path);
        if(item.status==='same'||item.status==='equivalent'||item.status==='absent'){
          outcome=item.status==='equivalent'?'equivalent':'same';counts.equal++;if(item.status==='equivalent')counts.skippedPaths.push(item.path);
          this.state.known[item.path]={op:v.op,sha256:v.sha256,versionId:v.versionId,
            at:v.eventAtUtc,equivalentHeads:item.equivalentHeadIds||null,
            equivalentSha:item.status==='equivalent'?item.equivalentHash:
              (v.op==='upsert'?C.equivalentSha(nodeFs.readFileSync(this.vaultFile(item.path)),item.path):null),
            localSha:item.localHash};
        }else if(item.status==='create'||item.status==='safe-update'){
          const data=await this.payload(v);
          const write=await this.writeImported(v.path,data,item.localHash);
          counts.undoRecords.push({path:item.path,action:item.status,
            backupAbsolutePath:write.backupPath||null,beforeSha:item.localHash,
            afterSha:v.sha256,afterVersionId:v.versionId});
          counts[item.status==='create'?'created':'updated']++;
          counts[item.status==='create'?'createdPaths':'updatedPaths'].push(item.path);
          outcome='applied';
          this.state.known[item.path]={op:v.op,sha256:v.sha256,versionId:v.versionId,
            equivalentSha:C.equivalentSha(data,item.path),
            equivalentHeads:item.equivalentHeadIds||null,at:v.eventAtUtc};
        }else if(item.status==='delete-review'&&allowDeletes&&!auto){
          const target=this.vaultFile(v.path);
          if(currentDigest(target)!==item.localHash)throw Error('Deletion source changed');
          const backupAbsolutePath=this.privateBackup(v.path);
          if(this.vault){
            const file=this.vault.getAbstractFileByPath(v.path);
            if(!file||file.children||currentDigest(target)!==item.localHash)throw Error('Deletion source changed');
            assertVaultContentDestination(this.vault,v.path);
            await this.vault.delete(file);
          }else nodeFs.unlinkSync(target);
          if(exists(target))throw Error('Deletion failed');
          counts.undoRecords.push({path:item.path,action:'delete',
            backupAbsolutePath,beforeSha:item.localHash,afterSha:null,
            afterVersionId:v.versionId});
          this.state.known[item.path]={op:'delete',sha256:null,versionId:v.versionId,at:v.eventAtUtc};
          counts.deletions++;outcome='applied';
        }else if(item.status==='conflict'||item.status==='delete-review'||item.status==='local-error'){
          counts.conflicts++;outcome='conflict';
        }else{counts.skipped++;continue;}
        this.state.processed[key]={outcome,at:this.clock()};
        if(v.originDeviceId!==this.state.deviceId){
          const ackId=sha(Buffer.from(key+'|'+outcome+'|'+this.state.deviceId));
          this.state.acks[ackId]={format:'vaultrelay.ack.v2',ackId,vaultGroupId:this.state.groupId,
            fromDeviceId:this.state.deviceId,toDeviceId:v.originDeviceId,packId:v.packId,
            versionId:v.versionId,path:v.path,contentSha256:v.sha256,outcome,
            equivalentSha256:item.status==='equivalent'?item.equivalentHash:null,
            localOriginalSha256:item.status==='equivalent'?item.localHash:null,
            createdAtUtc:utc(this.clock)};
        }
        await this.persist();
      }catch(e){counts.errors.push({path:v.path,error:String(e.message||e)});}
    }
    if(!auto&&counts.errors.length===0)this.state.initialReviewComplete=true;
    this.state.lastOperation={kind:auto?'auto-import':'download',at:this.clock(),counts};await this.persist();
    return counts;
  }
  writeInfoSync(force=false,manual=false){
    if(!this.state.syncEnabled&&!manual)return null;
    const d=this.dirs(true);const seq=++this.state.messageSeq;
    const infoId=`${this.state.deviceId}-${String(seq).padStart(8,'0')}-${uid().slice(0,8)}`;
    const knownEntries=Object.entries(this.state.known).filter(([path])=>!this.v70Blocks?.(path)).sort((a,b)=>a[0].localeCompare(b[0]));
    const versionsHash=sha(Buffer.from(JSON.stringify(knownEntries.map(([p,v])=>[p,v.sha256,v.versionId,v.op]))));
    const body={format:'vaultrelay.info.v2',vaultGroupId:this.state.groupId,originDeviceId:this.state.deviceId,
      infoId,deviceName:this.state.displayName||this.state.deviceId,createdAtUtc:utc(this.clock),lastContentAt:this.state.schedule.lastContentAt||0,
      knownVersionCount:knownEntries.length,knownVersionsSha256:versionsHash,
      pendingAckCount:Object.keys(this.state.acks).length};
    const target=nodePath.join(d.info,this.state.deviceId,`${infoId}.json`);
    atomicWrite(target,Buffer.from(JSON.stringify(body)));
    this.state.schedule.lastInfoAt=this.clock();return target;
  }
  async publishInfo(force=false){
    if(!this.state.syncEnabled)return {off:true};
    const file=this.writeInfoSync(force);await this.persist();return {file,localOnly:true};
  }
  async receiveInfo(){
    const root=this.dirs(false).info;let processed=0,ignored=0;
    if(!exists(root))return {processed,ignored};
    for(const device of nodeFs.readdirSync(root)){
      if(device===this.state.deviceId){ignored++;continue;}
      if(!C.DEVICE.test(device))continue;
      const dir=nodePath.join(root,device);if(!nodeFs.statSync(dir).isDirectory()||nodeFs.lstatSync(dir).isSymbolicLink())continue;
      for(const name of nodeFs.readdirSync(dir).filter(x=>x.endsWith('.json'))){
        const f=nodePath.join(dir,name);if(nodeFs.lstatSync(f).isSymbolicLink())continue;
        const key=device+'|'+name;
        if(this.state.seenInfo[key]){ignored++;continue;}
        try{
          if(nodeFs.statSync(f).size>1024*1024)throw Error('Oversized info');
          const bytes=nodeFs.readFileSync(f),x=JSON.parse(bytes.toString('utf8'));
          if(x.format!=='vaultrelay.info.v2'||x.vaultGroupId!==this.state.groupId||x.originDeviceId!==device||
             x.infoId+'.json'!==name||!Number.isSafeInteger(x.knownVersionCount)||
             !/^[a-f0-9]{64}$/.test(x.knownVersionsSha256))throw Error('Invalid info message');
          if(typeof x.deviceName==='string'&&x.deviceName.length<=80&&
             !/[\u0000-\u001f]/.test(x.deviceName))
            this.state.devices[device]={name:x.deviceName,at:this.clock()};
          this.state.seenInfo[key]={hash:sha(bytes),at:this.clock()};processed++;
        }catch(e){this.error('Info '+name+': '+String(e.message||e));}
      }
    }
    if(processed)await this.persist();return {processed,ignored};
  }
  async publishAck(){await this.persist();return {count:0,files:0};}
  async receiveAck(){return {accepted:0,ignored:0};}
  async tick(){
    if(!this.state.syncEnabled)return {off:true};
    if(this.running)return {busy:true};
    this.running=true;
    try{
      this.dirs(true);
      const now=this.clock(),s=this.state.schedule,plan=this.pendingPlan();this.schedulePending(plan);
      const result={pending:plan.changes.length,info:0,backups:0,receive:null,ack:0,errors:[]};
      if(now-(s.lastReceiveAt||0)>=60000){
        await this.receiveInfo();await this.receiveAck();
        const preview=await this.latestPlan();result.receive=await this.applyPlan(preview,{auto:true});
        s.lastReceiveAt=now;
      }
      if(plan.upserts&&now-(s.lastContentAt||0)>=15*60000 &&
        (now-(s.lastPendingAt||now)>=5*60000||now-(s.firstPendingAt||now)>=30*60000)){
        try{
          // An editor may silently rewrite CRLF/BOM. Do not auto-publish this
          // as a new version; users may still explicitly back up such changes.
          const safety=await this.latestPlan();
          const skipPaths=safety.items.filter(x=>x.formatAnalysis?.kind==='format-only').map(x=>x.path);
          result.formatOnlyDeferred=skipPaths.length;
          const sent=await this.safeUpload({allowFirstJoinBranches:false,allowDeletes:false});result.backups=sent.written;
        }catch(e){result.errors.push(String(e.message||e));this.error(e.message||e);}
      }
      if(now-(s.lastInfoAt||0)>=5*60000){await this.publishInfo();result.info++;}
      if(now-(s.lastAckAt||0)>=5*60000){const a=await this.publishAck();result.ack=a.count;}
      await this.persist();return result;
    }finally{this.running=false;}
  }
  async historicalComparison(version){
    const bytes=version.op==='upsert'?await this.payload(version):null;
    const currentFile=this.vaultFile(version.path),current=exists(currentFile)?nodeFs.readFileSync(currentFile):null;
    const currentHash=current?sha(current):null;
    const isMarkdown=/\.md$/i.test(version.path);
    let diff=null,formatAnalysis=null,isLatestHead=false;
    if(isMarkdown&&bytes!==null&&current!==null){
      formatAnalysis=C.compareTextBytes(bytes,current);
      if(bytes.length<=256*1024&&current.length<=256*1024){
        const decoder=new TextDecoder('utf-8',{fatal:true});
        try{diff=C.lineDiff(decoder.decode(bytes),decoder.decode(current));}catch(e){diff={error:String(e.message||e)};}
      }
      if(formatAnalysis.kind==='format-only'){
        const catalog=await this.scanCatalog(),h=C.heads(catalog.byPath[version.path]||[]);
        isLatestHead=!h.fork&&!h.warnings.length&&h.head?.versionId===version.versionId&&
          h.head?.sha256===version.sha256&&h.head?.packSha256===version.packSha256;
      }
    }
    return {version,currentHash,currentSize:current?.length??null,status:C.describe(currentHash,version),
      diff,formatAnalysis,isLatestHead,canRestoreFormat:formatAnalysis?.kind==='format-only'&&isLatestHead&&!this.state.syncEnabled};
  }

  // Explicit conflict resolution. The local original is never erased without a
  // verified safety backup; the remote version is always preserved in immutable ZIP history.
  // A = latest verified content version in the shared directory, B = this Vault's local file.
  async resolveConflict(path,choice,expectedLocalSha,expectedVersionId,expectedPackSha256){
    if(this.resolvingConflict)throw Error('Another conflict resolution is still running');
    this.resolvingConflict=true;
    try{
      if(this.state.syncEnabled)throw Error('Turn automatic synchronization OFF before resolving conflicts');
      if(!['keep-cloud','keep-local','keep-both'].includes(choice))throw Error('Invalid conflict choice');
      C.safePath(path);
      if(!C.HASH.test(expectedLocalSha||''))throw Error('Invalid expected local SHA');
      const preview=await this.latestPlan();
      const item=preview.items.find(x=>x.path===path);
      if(!item||item.status!=='conflict'||!item.version||item.version.op!=='upsert')
        throw Error('Conflict has changed; refresh the conflict list');
      const v=item.version;
      if(item.localHash!==expectedLocalSha||v.versionId!==expectedVersionId||
         v.packSha256!==expectedPackSha256)
        throw Error('Selected conflict or local file changed; refresh the list');
      const headGraph=C.heads(preview.catalog.byPath[path]||[]);
      if(headGraph.fork||headGraph.heads.length!==1||
         headGraph.warnings.length||headGraph.missingParents.length)
        throw Error('Cloud version chain is ambiguous or incomplete; manual resolution is unavailable');
      const file=this.vaultFile(path);
      if(!exists(file))throw Error('Local original is no longer present');
      const localBytes=nodeFs.readFileSync(file);
      if(sha(localBytes)!==expectedLocalSha)throw Error('Local file changed while resolving; refresh');
      const remoteBytes=await this.payload(v);
      if(sha(remoteBytes)!==v.sha256)throw Error('Remote history could not be verified');
      if(this.state.syncEnabled||this.scanLocalOne(path)!==expectedLocalSha)
        throw Error('Sync state or local file changed; refresh before resolving');
      if(choice==='keep-cloud'){
        const result=this.writeVault(path,remoteBytes,expectedLocalSha);
        this.state.known[path]={op:'upsert',sha256:v.sha256,versionId:v.versionId,at:v.eventAtUtc};
        this.state.lastOperation={kind:'resolve-conflict',choice,at:this.clock(),
          path,backupPath:result.backupPath,sha256:v.sha256};
        await this.persist();
        return {choice,path,sha256:v.sha256,backupPath:result.backupPath,publishedZip:null};
      }
      // For keeping B, publish a NEW child of the verified cloud head so that
      // both peers eventually agree. Merely changing known[] would hide a conflict.
      // This is a manual operation and intentionally writes a new content ZIP while OFF.
      let copyPath=null;
      if(choice==='keep-both'){
        const ext=nodePath.posix.extname(path);
        const stem=path.slice(0,path.length-ext.length);
        const label=` (云端版-${stamp(this.clock).replace(/[^0-9]/g,'')}-${v.originDeviceId.slice(3,11)})`;
        let chosen=null;
        for(let n=0;n<1000;n++){
          const candidate=stem+label+(n?`-${n}`:'')+ext;
          C.safePath(candidate);
          if(preview.catalog.byPath[candidate]||exists(this.vaultFile(candidate)))continue;
          chosen=candidate;break;
        }
        if(!chosen)throw Error('No safe unused filename for retaining both versions');
        copyPath=chosen;
      }
      const backupPath=this.privateBackup(path); // snapshot B before declaring a resolution
      if(!backupPath)throw Error('Could not preserve local original');
      let copyCreated=false;
      if(copyPath){
        if(this.scanLocalOne(path)!==expectedLocalSha)throw Error('Local file changed after backup');
        this.writeVault(copyPath,remoteBytes,null);
        copyCreated=true;
      }
      const payloads=[{path,bytes:localBytes,parentVersionId:v.versionId,
        baseSha256:v.sha256}];
      if(copyPath)payloads.push({path:copyPath,bytes:remoteBytes,
        parentVersionId:null,baseSha256:null});
      try{
        // Re-check the remote graph before publishing the new immutable successor.
        const newer=await this.latestPlan();
        const current=newer.items.find(x=>x.path===path);
        if(!current||current.version?.versionId!==v.versionId||
           current.version?.packSha256!==v.packSha256||
           this.scanLocalOne(path)!==expectedLocalSha||this.state.syncEnabled)
          throw Error('Cloud or local content changed; no conflict resolution was published');
        if(copyPath&&(newer.catalog.byPath[copyPath]||this.scanLocalOne(copyPath)!==v.sha256))
          throw Error('Retained-copy path changed; refusing to publish');
        const seq=Math.max(this.state.seq||0,
          ...newer.catalog.packages.filter(x=>x.originDeviceId===this.state.deviceId).map(x=>x.originSeq))+1;
        const packId=uid(),zip=new this.zip(),entries=[];
        for(const item of payloads){
          if(item.bytes.length>C.MAX_FILE)throw Error('Conflict file exceeds safe upload limit');
          const num=String(entries.length+1).padStart(4,'0');
          const e={path:item.path,versionId:`${packId}:${num}`,
            parentVersionId:item.parentVersionId,op:'upsert',
            eventAtUtc:utc(this.clock),baseSha256:item.baseSha256,
            sha256:sha(item.bytes),size:item.bytes.length,payload:`files/${num}.bin`};
          zip.file(e.payload,item.bytes,{binary:true,compression:'DEFLATE',compressionOptions:{level:3}});
          entries.push(e);
        }
        const manifest={format:'vaultrelay.content.v2',vaultGroupId:this.state.groupId,
          packId,originDeviceId:this.state.deviceId,originSeq:seq,createdAtUtc:utc(this.clock),entries};
        C.manifest(manifest,this.state.groupId);
        zip.file(VR_CONTENT_MANIFEST,JSON.stringify(manifest,null,2));
        const bytes=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:3}});
        if(bytes.length>C.MAX_PACK)throw Error('Conflict resolution ZIP exceeds package limit');
        if(this.scanLocalOne(path)!==expectedLocalSha||this.state.syncEnabled)
          throw Error('Local file changed during packaging; refusing publication');
        const name=`${stamp(this.clock)}__${this.state.deviceId}__${String(seq).padStart(8,'0')}__${packId.slice(0,8)}.zip`;
        const dest=nodePath.join(this.dirs(true).content,name);
        atomicWrite(dest,bytes);
        const verified=await this.readPack(dest,true);
        if(verified.manifest.packId!==packId)throw Error('Published conflict package verification failed');
        this.state.seq=seq;
        for(const e of entries)this.state.known[e.path]={
          op:'upsert',sha256:e.sha256,versionId:e.versionId,at:e.eventAtUtc};
        this.state.schedule.lastContentAt=this.clock();
        this.state.lastOperation={kind:'resolve-conflict',choice,at:this.clock(),
          path,copyPath,backupPath,zip:name,localOnly:true};
        await this.persist();
        return {choice,path,copyPath,backupPath,publishedZip:name,sha256:entries[0].sha256};
      }catch(err){
        // If a pre-publication failure occurred, the extra local file is harmless;
        // do not remove it if the ZIP may have been published already.
        // Explicitly report the interruption so that the user rechecks all state.
        throw Error('Conflict resolution incomplete; inspect new content ZIPs and the local copy before retrying. '+err.message);
      }
    }finally{this.resolvingConflict=false;}
  }

  draftRoot(){
    return nodePath.join(this.vaultPath,'Vault Relay 合并草稿');
  }
  findSharedAncestor(a,b,byPath){
    const lookup=new Map(byPath.map(v=>[v.versionId,v]));
    const collect=(v)=>{
      const out=new Map(),queue=[{id:v.versionId,d:0}];
      while(queue.length){
        const q=queue.shift();
        if(out.has(q.id))continue;
        out.set(q.id,q.d);
        const z=lookup.get(q.id);
        if(z)for(const parent of C.parentsOf(z))queue.push({id:parent,d:q.d+1});
      }
      return out;
    };
    const x=collect(a),y=collect(b);
    const common=[...x.keys()].filter(z=>y.has(z));
    common.sort((u,v)=>x.get(u)+y.get(u)-x.get(v)-y.get(v));
    return common.length?lookup.get(common[0]):null;
  }
  async beginSmartMerge(path){
    if(this.state.syncEnabled)throw Error('请先关闭自动同步，再创建合并草稿');
    if(!/\.md$/i.test(path))throw Error('智能合并目前只支持 Markdown 文件');
    C.safePath(path);
    if(this.state.drafts[path])throw Error('本文件已有待确认的智能合并草稿');
    let catalog=await this.scanCatalog(),h=C.heads(catalog.byPath[path]||[]);
    if(catalog.warnings.length||h.warnings.length||h.missingParents.length)
      throw Error('Historical content is incomplete; cannot safely create draft');
    if(h.heads.length===0)throw Error('No verified shared versions to merge');
    const currentFile=this.vaultFile(path);
    const current=exists(currentFile)?nodeFs.readFileSync(currentFile):null;
    if(h.heads.length===1){
      if(current===null)throw Error('Only one shared version exists and local file is missing');
      const v=h.head,localSha=sha(current),equiv=C.equivalentSha(current,path);
      const origin=await this.payload(v);
      if(localSha===v.sha256||(equiv&&equiv===C.equivalentSha(origin,path)))
        throw Error('Local file and shared version are already equivalent; no merge needed');
      const known=this.state.known[path];
      if(known?.versionId===v.versionId)
        throw Error('This is a normal local edit, not a branch conflict. Use Upload Files');
      if(known?.versionId && !catalog.byPath[path].some(x=>x.versionId===known.versionId))
        throw Error('Local base version missing from shared history');
      // Preserve the local independent version in a fully verified immutable ZIP
      // before writing the editable merge draft. This is a deliberate action.
      await this.publishVersions([{path,bytes:current,
        parentVersionId:known?.versionId||null,baseSha256:known?.sha256||null,
        mergeParents:[]}],{kind:'preserve-local-merge-source'});
      catalog=await this.scanCatalog();h=C.heads(catalog.byPath[path]||[]);
    }
    if(h.heads.length<2||!h.fork)
      throw Error('没有至少两个需要合并的独立版本');
    // With 3+ source devices, merge two branches at a time. The remaining
    // heads are never consumed without user review in later rounds.
    if(current!==null){
      const currentSha=sha(current);
      if(!h.heads.some(v=>v.sha256===currentSha)){
        const equiv=C.equivalentSha(current,path);
        let match=false;
        if(equiv)for(const v of h.heads){
          if(C.equivalentSha(await this.payload(v),path)===equiv){match=true;break;}
        }
        if(!match)throw Error('Local file contains additional unrecorded changes; export it before merging');
      }
    }
    const snapshot=h.heads.slice().sort((a,b)=>a.versionId.localeCompare(b.versionId));
    const sources=snapshot.slice(0,2);
    const [a,b]=sources;
    const ancestor=this.findSharedAncestor(a,b,catalog.byPath[path]||[]);
    const decoder=new TextDecoder('utf-8',{fatal:true});
    const bufA=await this.payload(a),bufB=await this.payload(b);
    if(bufA.length>512*1024||bufB.length>512*1024)
      throw Error('合并草稿暂支持单份不超过 512 KiB 的 Markdown');
    let ta,tb,base=null;
    try{
      ta=decoder.decode(bufA);tb=decoder.decode(bufB);
      if(ancestor&&ancestor.op==='upsert')base=decoder.decode(await this.payload(ancestor));
    }catch(err){throw Error('Markdown is not valid UTF-8: '+err.message);}
    const nameA=a.originName||a.originDeviceId,nameB=b.originName||b.originDeviceId;
    const merged=VRMerge.generate(base,ta,tb,nameA,nameB);
    const rel=nodePath.posix.join('Vault Relay 合并草稿',
      path.replace(/\.md$/i,'（智能合并）.md'));
    const abs=nodePath.join(this.vaultPath,...rel.split('/'));
    if(exists(abs))throw Error('Merge draft already exists: '+rel);
    const scan=await this.scanCatalog();
    const check=C.heads(scan.byPath[path]||[]);
    if(check.fork!==true||
       check.heads.map(v=>v.versionId).sort().join('|')!==snapshot.map(v=>v.versionId).sort().join('|'))
      throw Error('Shared versions changed while drafting; retry');
    atomicWrite(abs,Buffer.from(merged,'utf8'));
    const meta={originalPath:path,draftPath:rel,initialSha:sha(Buffer.from(merged,'utf8')),
      initialEquivalentSha:C.equivalentSha(Buffer.from(merged,'utf8'),rel),
      heads:sources.map(v=>({versionId:v.versionId,sha256:v.sha256,packSha256:v.packSha256})),
      snapshotHeads:snapshot.map(v=>({versionId:v.versionId,sha256:v.sha256,packSha256:v.packSha256})),
      remainingHeads:snapshot.length-2,sourceNames:[nameA,nameB],createdAt:this.clock(),edited:false};
    this.state.drafts[path]=meta;
    await this.persist();
    return meta;
  }
  async noteDraftModification(filePath,renameInApp=null){
    const draft=Object.values(this.state.drafts).find(x=>x.draftPath===filePath);
    if(!draft||draft.edited)return {changed:false};
    const src=nodePath.join(this.vaultPath,...filePath.split('/'));
    if(!exists(src))return {changed:false};
    const bytes=nodeFs.readFileSync(src);
    if(sha(bytes)===draft.initialSha ||
       (C.equivalentSha(bytes,filePath)===draft.initialEquivalentSha))
      return {changed:false};
    const targetRel=filePath.replace('（智能合并）.md','.md');
    if(targetRel===filePath||exists(nodePath.join(this.vaultPath,...targetRel.split('/'))))
      throw Error('Cannot rename edited merge draft: destination already exists');
    if(renameInApp)await renameInApp(filePath,targetRel);
    else nodeFs.renameSync(src,nodePath.join(this.vaultPath,...targetRel.split('/')));
    if(!exists(nodePath.join(this.vaultPath,...targetRel.split('/'))))
      throw Error('Merge draft rename could not be verified');
    draft.draftPath=targetRel;
    draft.edited=true;
    draft.renamedAt=this.clock();
    await this.persist();
    return {changed:true,draftPath:targetRel,originalPath:draft.originalPath};
  }
  async finishSmartMerge(path){
    if(this.state.syncEnabled)throw Error('Turn automatic sync OFF before publishing merged version');
    const draft=this.state.drafts[path];
    if(!draft)throw Error('No pending merge draft for this file');
    const abs=nodePath.join(this.vaultPath,...draft.draftPath.split('/'));
    if(!exists(abs))throw Error('Merge draft is missing');
    const originalDraft=nodeFs.readFileSync(abs);
    const text=new TextDecoder('utf-8',{fatal:true}).decode(originalDraft);
    // Strip the exact plugin-generated header before publishing a clean note.
    const clean=text.replace(/^> \[!warning\] Vault Relay 智能合并草稿\n> 蓝色来自 [^\n]*\n> 请逐段编辑，[^\n]*\n\n/,'');
    const merged=Buffer.from(clean,'utf8');
    if(!draft.edited||sha(merged)===draft.initialSha)
      throw Error('Please edit the smart-merge draft before finalizing');
    if(VRMerge.unresolved(text)||
       /^> \[!(info|warning|vr-blue|vr-orange)\] .*的版本（(蓝色|橙色)）/m.test(text))
      throw Error('未解决的蓝色/橙色来源标记仍存在，请先在草稿中编辑并移除');
    const catalog=await this.scanCatalog(),head=C.heads(catalog.byPath[path]||[]);
    const snapshot=draft.snapshotHeads||draft.heads;
    if(catalog.warnings.length||head.warnings.length||head.missingParents.length||
      !head.fork||head.heads.length!==snapshot.length)
      throw Error('Shared versions have changed or are incomplete; merge cannot be published');
    for(const ref of snapshot){
      const seen=head.heads.find(v=>v.versionId===ref.versionId &&
        v.sha256===ref.sha256&&v.packSha256===ref.packSha256);
      if(!seen)throw Error('One original version changed; recheck merge draft');
    }
    const localFile=this.vaultFile(path),before=exists(localFile)?sha(nodeFs.readFileSync(localFile)):null;
    // Replace only after verifying both historical versions and the exact
    // original file SHA. writeVault creates a separately checked local backup.
    const backup=this.writeVault(path,merged,before);
    const [parent,...extra]=draft.heads;
    const published=await this.publishVersions([{
      path,bytes:merged,parentVersionId:parent.versionId,
      baseSha256:parent.sha256,mergeParents:extra.map(x=>x.versionId)}],{kind:'smart-merge-final'});
    // Remove draft only after finished ZIP was verified; preserve its
    // contents in the new full-file history package.
    nodeFs.unlinkSync(abs);
    delete this.state.drafts[path];
    this.state.lastOperation={kind:'smart-merge-final',path,at:this.clock(),
      zip:published.pack,backupPath:backup.backupPath};
    await this.persist();
    return {path,published:published.pack,backupPath:backup.backupPath};
  }
  async exportLocalZip(target,{includeSettings=false}={}){
    const out=nodePath.resolve(String(target||''));
    const vault=nodeFs.realpathSync(this.vaultPath);
    if(!nodePath.isAbsolute(out)||out===vault||out.startsWith(vault+nodePath.sep))
      throw Error('Export ZIP must be outside the Obsidian Vault');
    if(!out.toLowerCase().endsWith('.zip'))throw Error('Export path must end with .zip');
    if(this.state.shareRoot&&exists(this.state.shareRoot)){
      const share=nodeFs.realpathSync(this.state.shareRoot);
      if(out===share||out.startsWith(share+nodePath.sep))
        throw Error('Offline ZIP must not be inside the Baidu synchronization folder');
    }
    if(exists(out))throw Error('Export filename already exists; choose another name');
    const files=[];
    const walk=(dir,prefix)=>{
      for(const ent of nodeFs.readdirSync(dir,{withFileTypes:true})){
        if(!includeSettings&&prefix===''&&ent.name==='.obsidian')continue;
        const rel=prefix?prefix+'/'+ent.name:ent.name;
        const full=nodePath.join(dir,ent.name);
        if(ent.isSymbolicLink())continue;
        if(ent.isDirectory())walk(full,rel);
        else if(ent.isFile()){
          const st=nodeFs.statSync(full);
          if(st.size>C.MAX_FILE)throw Error('Exported file exceeds 128 MiB: '+rel);
          files.push({path:rel,full,size:st.size});
        }
      }
    };
    walk(vault,'');
    if(!files.length)throw Error('No files found to export');
    const total=files.reduce((n,x)=>n+x.size,0);
    if(total>512*1024*1024)throw Error('Export exceeds 512 MiB in-memory safety limit');
    if(files.length>20000)throw Error('Too many files for single ZIP export');
    const zip=new this.zip(),manifest=[];
    for(const f of files){
      const bytes=nodeFs.readFileSync(f.full);
      if(bytes.length!==f.size)throw Error('File changed while exporting: '+f.path);
      zip.file(f.path,bytes,{binary:true,compression:'DEFLATE',compressionOptions:{level:3}});
      manifest.push({path:f.path,size:bytes.length,sha256:sha(bytes)});
    }
    const doc={format:'vaultrelay.offline-export.v1',createdAt:utc(this.clock),
      groupId:this.state.groupId,deviceName:this.state.displayName||null,
      includesSettings:includeSettings,files:manifest};
    const manifestPath='__VaultRelay_export_manifest.json';
    if(files.some(x=>x.path===manifestPath))throw Error('Reserved export manifest filename already exists');
    zip.file(manifestPath,JSON.stringify(doc,null,2));
    const output=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:3}});
    if(output.length>512*1024*1024)throw Error('Generated export ZIP exceeds limit');
    // Detect external edits before committing export.
    for(const f of files)if(sha(nodeFs.readFileSync(f.full))!==manifest.find(x=>x.path===f.path)?.sha256)
      throw Error('A local file changed during export: '+f.path);
    atomicWrite(out,output);
    const verified=await this.zip.loadAsync(nodeFs.readFileSync(out));
    const saved=JSON.parse(await verified.file(manifestPath).async('string'));
    for(const entry of saved.files){
      const payload=verified.file(entry.path);
      if(!payload)throw Error('Missing ZIP entry '+entry.path);
      if(sha(await payload.async('nodebuffer'))!==entry.sha256)throw Error('Export ZIP SHA mismatch: '+entry.path);
    }
    return {output:out,files:manifest.length,bytes:output.length,includeSettings};
  }
  // A deliberate, OFF-only byte restoration from a verified *latest* history entry.
  // Never silently accept normalized text as byte-identical.
  async restoreFormatOnly(version,expectedCurrentSha){
    if(this.state.syncEnabled)throw Error('Turn synchronization OFF before repairing bytes');
    if(!version||version.op!=='upsert'||!/\.md$/i.test(version.path))throw Error('Only Markdown full versions are eligible');
    C.safePath(version.path);
    if(!C.HASH.test(expectedCurrentSha||''))throw Error('Invalid expected local hash');
    const catalog=await this.scanCatalog(),head=C.heads(catalog.byPath[version.path]||[]);
    const v=head.head;
    if(head.fork||head.warnings.length||!v||v.versionId!==version.versionId||
       v.sha256!==version.sha256||v.packSha256!==version.packSha256)
      throw Error('Selected historical version is not the latest unambiguous verified head');
    const file=this.vaultFile(v.path);
    if(!exists(file))throw Error('Current local file does not exist');
    const before=nodeFs.readFileSync(file),beforeSha=sha(before);
    if(beforeSha!==expectedCurrentSha)throw Error('Local file changed after comparison; compare again');
    const verifiedBytes=await this.payload(v);
    const analysis=C.compareTextBytes(verifiedBytes,before);
    if(analysis.kind!=='format-only')throw Error('Content is not confirmed format-only; refusing to overwrite');
    const result=this.writeVault(v.path,verifiedBytes,beforeSha);
    this.state.known[v.path]={op:v.op,sha256:v.sha256,versionId:v.versionId,at:v.eventAtUtc};
    this.state.lastOperation={kind:'format-restore',at:this.clock(),path:v.path,
      backupPath:result.backupPath,restoredSha:v.sha256};
    await this.persist();
    return {path:v.path,backupPath:result.backupPath,sha256:v.sha256,analysis};
  }
}
module.exports={V2Engine,emptyState,sha,uid,atomicWrite,assertSafeBase};

return module.exports;})();
// END ORIGINAL batch_VREngine
return {...VREngine,core:VRCore};}
function mobile(){
// BEGIN ORIGINAL batch_VRMobileCore
const VRMobileCore=(()=>{const module={exports:{}};
'use strict';
// Browser/Capacitor safe protocol core. Shared validation and DAG rules with Windows.
const HASH=/^[a-f0-9]{64}$/;
const GROUP=/^vg-[a-z0-9]{16,40}$/;
const DEVICE=/^vr-[a-z0-9]{16,64}$/;
const PACK=/^[a-f0-9]{24,64}$/;
const MAX_ENTRIES=60;
const MAX_FILE=128*1024*1024;
const MAX_PACK=160*1024*1024;
const MAX_MANIFEST=1024*1024;
function check(ok,message){if(!ok)throw Error(message);}
// V4.0.12: two exact root directories and every descendant stay OUT of
// formal-note synchronization, on both case-sensitive and Windows vaults.
// This never deletes/moves files or changes the user's version history.
function isSyncExcludedPath(p){
  if(typeof p!=='string')return false;
  const first=p.split('/')[0].toLowerCase();
  return first==='.obsidian'||first==='vaultrelay-transfer';
}
function safePath(p){
  check(typeof p==='string'&&p.length>0&&p.length<=1024,'Invalid file path');
  check(!/[\\:\u0000-\u001f]/.test(p)&&!p.startsWith('/')&&!p.endsWith('/'),'Unsafe file path');
  const seg=p.split('/');
  check(seg.every(s=>s&&s!=='.'&&s!=='..'&&s!=='__proto__'&&s!=='constructor'&&s!=='prototype'),'Unsafe path segments');
  check(!isSyncExcludedPath(p),'Excluded sync working directory');
  // Preserve older internal/unsafe exclusions; no new rules for ordinary folders.
  check(!['.trash','.vault-relay-merge-drafts','Vault Relay 合并草稿','VaultRelay'].includes(seg[0]),'Excluded private directory');
  return p;
}
function validId(id,re,label){check(typeof id==='string'&&re.test(id),`Invalid ${label}`);return id;}
function validHash(h,label){check(typeof h==='string'&&HASH.test(h),`Invalid ${label}`);return h;}
function manifest(raw,group){
  check(raw&&typeof raw==='object'&&!Array.isArray(raw),'Invalid manifest');
  check(raw.format==='vaultrelay.content.v2','Unsupported pack format');
  validId(raw.vaultGroupId,GROUP,'group');
  if(group)check(raw.vaultGroupId===group,'Wrong Vault group');
  validId(raw.originDeviceId,DEVICE,'origin device');
  if(raw.originName!==undefined)
    check(typeof raw.originName==='string'&&raw.originName.length<=80 &&
      !/[\u0000-\u001f]/.test(raw.originName),'Invalid origin name');
  validId(raw.packId,PACK,'pack ID');
  check(Number.isSafeInteger(raw.originSeq)&&raw.originSeq>0,'Invalid sequence');
  check(typeof raw.createdAtUtc==='string'&&!Number.isNaN(Date.parse(raw.createdAtUtc)),'Invalid pack time');
  check(Array.isArray(raw.entries)&&raw.entries.length>0&&raw.entries.length<=MAX_ENTRIES,'Invalid entry count');
  const paths=new Set(),versions=new Set(),payloads=new Set();
  let total=0;
  for(let i=0;i<raw.entries.length;i++){
    const e=raw.entries[i];
    check(e&&typeof e==='object'&&!Array.isArray(e),'Invalid version entry');
    safePath(e.path);check(!paths.has(e.path),'Duplicate file path');paths.add(e.path);
    check(typeof e.versionId==='string'&&e.versionId===`${raw.packId}:${String(i+1).padStart(4,'0')}`,'Invalid version ID');
    check(!versions.has(e.versionId),'Duplicate version ID');versions.add(e.versionId);
    check(e.parentVersionId===null||(typeof e.parentVersionId==='string'&&/^[a-f0-9]{24,64}:[0-9]{4}$/.test(e.parentVersionId)),'Invalid parent version');
    check(e.parentVersionId!==e.versionId,'Cyclic self-parent');
    if(e.mergeParents!==undefined){
      check(Array.isArray(e.mergeParents)&&e.mergeParents.length<=24,'Invalid merge parents');
      check(new Set(e.mergeParents).size===e.mergeParents.length,'Duplicate merge parents');
      for(const id of e.mergeParents)
        check(typeof id==='string'&&/^[a-f0-9]{24,64}:[0-9]{4}$/.test(id)&&
          id!==e.versionId&&id!==e.parentVersionId,'Invalid merge parent ID');
    }
    check(e.op==='upsert'||e.op==='delete','Invalid operation');
    check(typeof e.eventAtUtc==='string'&&!Number.isNaN(Date.parse(e.eventAtUtc)),'Invalid event time');
    check(e.baseSha256===null||(typeof e.baseSha256==='string'&&HASH.test(e.baseSha256)),'Invalid base hash');
    if(e.op==='upsert'){
      validHash(e.sha256,'entry hash');
      check(Number.isSafeInteger(e.size)&&e.size>=0&&e.size<=MAX_FILE,'Oversized file');
      check(e.payload===`files/${String(i+1).padStart(4,'0')}.bin`,'Unexpected ZIP payload');
      check(!payloads.has(e.payload),'Duplicate ZIP payload');payloads.add(e.payload);
      total+=e.size;
    }else{
      check(e.sha256===null&&e.size===0&&e.payload===null,'Invalid deletion tombstone');
    }
  }
  check(total<=MAX_PACK,'Uncompressed package too large');
  return raw;
}
function parentsOf(v){
  return [v.parentVersionId,...(Array.isArray(v.mergeParents)?v.mergeParents:[])].filter(Boolean);
}
function heads(list){
  const unique=new Map(),warnings=[];
  for(const v of list){
    const old=unique.get(v.versionId);
    if(old){
      if(old.sha256!==v.sha256||old.op!==v.op||old.parentVersionId!==v.parentVersionId||
         JSON.stringify(old.mergeParents||[])!==JSON.stringify(v.mergeParents||[]))
        warnings.push('Duplicate version ID with different content');
    }else unique.set(v.versionId,v);
  }
  const ids=new Set(unique.keys()),consumed=new Set();
  for(const v of unique.values())for(const id of parentsOf(v))if(ids.has(id))consumed.add(id);
  const live=[...unique.values()].filter(v=>!consumed.has(v.versionId));
  const variants=new Set(live.map(v=>v.op+':'+(v.sha256||'')));
  return {head:live.length&&variants.size===1?live.slice().sort((a,b)=>a.versionId.localeCompare(b.versionId))[0]:null,
    fork:variants.size>1||(list.length>0&&live.length===0),heads:live,warnings,
    missingParents:[...new Set([...unique.values()].flatMap(v=>parentsOf(v)).filter(x=>!ids.has(x)))],
    unresolved:live.length>1};
}
function isAncestor(versionId,head,versions){
  if(!versionId||!head)return false;
  const byId=new Map(versions.map(v=>[v.versionId,v]));
  const todo=[head.versionId],seen=new Set();
  while(todo.length){
    const cur=todo.pop();
    if(cur===versionId)return true;
    if(seen.has(cur))continue;
    seen.add(cur);
    const v=byId.get(cur);
    if(v)todo.push(...parentsOf(v));
  }
  return false;
}

function bytes(v){return v instanceof Uint8Array?v:new Uint8Array(v instanceof ArrayBuffer?v:v.buffer,v.byteOffset||0,v.byteLength);}
function hex(v){return [...bytes(v)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function uid(){
  if(!globalThis.crypto||typeof globalThis.crypto.getRandomValues!=='function')throw Error('当前系统缺少安全随机数接口');
  const r=new Uint8Array(16);globalThis.crypto.getRandomValues(r);return hex(r);
}
async function sha(v){
  if(!globalThis.crypto?.subtle)throw Error('当前 Obsidian 环境无法进行 SHA-256 校验');
  const x=bytes(v),copy=new Uint8Array(x.length);copy.set(x);
  return hex(await globalThis.crypto.subtle.digest('SHA-256',copy.buffer));
}
async function equivalentSha(v,path,limit=16*1024*1024){
  const x=bytes(v);
  if(!/\.md$/i.test(path)||x.byteLength>limit)return null;
  try{
    const bom=x.length>=3&&x[0]===239&&x[1]===187&&x[2]===191;
    const text=new TextDecoder('utf-8',{fatal:true}).decode(bom?x.subarray(3):x);
    if(text.includes('\0'))return null;
    return await sha(new TextEncoder().encode(text.replace(/\r\n/g,'\n')));
  }catch(_){return null;}
}
function stamp(){return new Date().toISOString().replace(/[-:]/g,'').replace('.','');}
function obj(){return Object.create(null);}
module.exports={isSyncExcludedPath,safePath,validId,manifest,heads,isAncestor,parentsOf,
  HASH,GROUP,DEVICE,PACK,MAX_ENTRIES,MAX_FILE,MAX_PACK,MAX_MANIFEST,
  bytes,hex,uid,sha,equivalentSha,stamp,obj};

return module.exports;})();
// END ORIGINAL batch_VRMobileCore
// BEGIN ORIGINAL batch_VRMobileEngine
const VRMobileEngine=(()=>{const module={exports:{}};
'use strict';
const M=VRMobileCore;
const TRANSFER='VaultRelay-Transfer';
const LIMIT_ZIP=64*1024*1024;
const LIMIT_UNCOMPRESSED=100*1024*1024;
const PACKAGE_NAME=/^\d{8}T\d{9}Z__vr-[a-z0-9]{16,64}__\d{6,12}__[a-f0-9]{8}\.zip$/;
function utc(){return new Date().toISOString();}
function unique(items){return [...new Set(items)];}
function bytesAB(v){const b=M.bytes(v);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}
function planSignature(plan){return JSON.stringify(plan.items.map(x=>[x.path,x.status,x.localHash||null,x.version?.versionId||null,x.version?.sha256||null,x.version?.packSha256||null,x.heads||null]));}
class MobileEngine{
  constructor({vault,adapter,state,zip,persist}){
    this.vault=vault;this.adapter=adapter;this.state=state;this.zip=zip;
    this.persist=persist||(async()=>{});
    M.validId(state.groupId,M.GROUP,'group');
    M.validId(state.deviceId,M.DEVICE,'device');
    state.known||={};state.acks||={};state.publishedAckIds||={};
    state.receivedAcks||={};state.devices||={};state.errors||=[];
    state.localDraftPacks ||= {}; // V4.0.14 local-only withdrawal provenance.
    state.schedule||={};
    this.busy=false;
  }
  paths(){
    const core=TRANSFER+'/internal/core/VaultRelay/'+this.state.groupId;
    return {root:core,inbox:core+'/content',outbox:TRANSFER+'/outbox',
      ack:core+'/ack/'+this.state.deviceId,info:core+'/info/'+this.state.deviceId,
      backup:TRANSFER+'/recovery/backups'};
  }
  async mk(dir){
    const seg=dir.split('/');let cur='';
    for(const part of seg){cur=cur?cur+'/'+part:part;
      if(!await this.adapter.exists(cur))await this.adapter.mkdir(cur);
    }
  }
  async mkVault(dir){
    const seg=dir.split('/');let cur='';
    for(const part of seg){
      cur=cur?cur+'/'+part:part;
      if(!await this.adapter.exists(cur))await this.vault.createFolder(cur);
    }
  }
  async initFolders(){
    const p=this.paths();
    for(const path of [p.inbox,p.outbox])await this.mk(path);
    return p;
  }
  async list(dir){
    if(!await this.adapter.exists(dir))return [];
    return (await this.adapter.list(dir)).files.sort();
  }
  async checkedPack(raw,{filename}={}){
    const buf=M.bytes(raw);
    if(!buf.length||buf.length>LIMIT_ZIP)throw Error('ZIP 为空或超过 移动端 64 MiB 安全读取限制');
    const z=await this.zip.loadAsync(buf,{checkCRC32:false});
    const meta=z.file(VR_CONTENT_MANIFEST);
    if(!meta&&z.file(VR_LEGACY_MANIFEST))throw new VRRetiredZipError();
    if(!meta||meta._data?.uncompressedSize>M.MAX_MANIFEST)throw Error('无效的 ZIP 正文清单');
    const manifest=M.manifest(JSON.parse(await meta.async('string')),this.state.groupId);
    if(filename){
      if(!PACKAGE_NAME.test(filename))throw Error('ZIP 文件名不是 Vault Relay 正式内容包');
      const parts=filename.match(/__([^_]+)__(\d+)__([a-f0-9]{8})\.zip$/);
      if(!parts||parts[1]!==manifest.originDeviceId||Number(parts[2])!==manifest.originSeq||
         parts[3]!==manifest.packId.slice(0,8))throw Error('文件名与包内的设备、序号或 Pack ID 不一致');
    }
    const allowed=new Set([VR_CONTENT_MANIFEST,'files/']);
    let total=0;
    for(const e of manifest.entries)if(e.op==='upsert'){
      allowed.add(e.payload);
      const entry=z.file(e.payload);
      if(!entry||entry._data?.uncompressedSize!==e.size)throw Error('ZIP 文件大小与 manifest 不一致');
      total+=e.size;
    }
    if(total>LIMIT_UNCOMPRESSED)throw Error('ZIP 内容超过 移动端 100 MiB 内存保护限制');
    if(Object.keys(z.files).some(k=>!allowed.has(k)))throw Error('ZIP 有意料之外的内部路径');
    for(const e of manifest.entries)if(e.op==='upsert'){
      const payload=await z.file(e.payload).async('uint8array');
      if(payload.length!==e.size||await M.sha(payload)!==e.sha256)
        throw Error('ZIP 内文件的 SHA-256 校验失败：'+e.path);
    }
    return {manifest,zip:z,sha256:await M.sha(buf),bytes:buf.length};
  }
  async importFiles(files){
    await this.initFolders();
    const done=[],errors=[];
    for(const f of files){
      try{
        if(!PACKAGE_NAME.test(f.name))throw Error('不是 Vault Relay 正式 ZIP 文件名');
        if(f.size>LIMIT_ZIP)throw Error('文件超过 移动端 64 MiB 安全限制');
        const raw=M.bytes(await f.arrayBuffer());
        const pack=await this.checkedPack(raw,{filename:f.name});
        const target=this.paths().inbox+'/'+f.name;
        if(await this.adapter.exists(target)){
          const old=await this.adapter.readBinary(target);
          if(await M.sha(old)!==pack.sha256)throw Error('已有同名文件，但内容不同：拒绝覆盖');
          done.push({name:f.name,already:true});continue;
        }
        await this.adapter.writeBinary(target,bytesAB(raw));
        const copied=await this.checkedPack(await this.adapter.readBinary(target),{filename:f.name});
        if(copied.sha256!==pack.sha256)throw Error('导入后校验失败，请不要确认下载');
        done.push({name:f.name,already:false});
      }catch(err){errors.push({name:f.name||'未命名',error:String(err.message||err)});}
    }
    await this.persist();return {done,errors};
  }
  async scanCatalog(){
    const c={packages:[],byPath:M.obj(),warnings:[],count:0};
    for(const dir of [this.paths().inbox]){
      for(const file of await this.list(dir)){
        const name=file.slice(dir.length+1);
        if(!PACKAGE_NAME.test(name))continue;
        try{
          if(!PACKAGE_NAME.test(name))throw Error('不支持的同步 ZIP 文件名');
          const stat=await this.adapter.stat(file);
          if(stat?.size>LIMIT_ZIP)throw Error('ZIP 过大（移动端限制 64 MiB）');
          const rec=await this.checkedPack(await this.adapter.readBinary(file),{filename:name});
          c.packages.push({name,path:file,packId:rec.manifest.packId,
            originDeviceId:rec.manifest.originDeviceId,originSeq:rec.manifest.originSeq,
            createdAtUtc:rec.manifest.createdAtUtc,sha256:rec.sha256});
          c.count++;
          for(const e of rec.manifest.entries){
            if(M.isSyncExcludedPath(e.path)||isObsidianConfigPath(this.vault,e.path))continue;
            (c.byPath[e.path] ||= []).push({...e,
            packId:rec.manifest.packId,packName:name,packPath:file,packSha256:rec.sha256,
            originDeviceId:rec.manifest.originDeviceId,
            originName:rec.manifest.originName||rec.manifest.originDeviceId,
            createdAtUtc:rec.manifest.createdAtUtc});
          }
        }catch(err){if(!(err instanceof VRRetiredZipError))c.warnings.push({file,error:String(err.message||err)});}
      }
    }
    return c;
  }
  async scanVault(){
    const map=M.obj(),errors=[],privatePaths=this.v70PrivatePaths?.();
    for(const f of this.vault.getFiles()){
      if(!f||M.isSyncExcludedPath(f.path)||isObsidianConfigPath(this.vault,f.path)||privatePaths?.has(f.path.normalize('NFC').toLowerCase()))continue;
      try{M.safePath(f.path);}catch(_){continue;}
      if(f.stat?.size>M.MAX_FILE){errors.push({path:f.path,error:'文件超过 128 MiB'});continue;}
      try{
        const raw=await this.vault.readBinary(f);
        map[f.path]={sha256:await M.sha(raw),size:M.bytes(raw).length,mtime:f.stat?.mtime||Date.now()};
      }catch(err){errors.push({path:f.path,error:String(err.message||err)});}
    }
    return {files:map,errors};
  }
  async payload(version){
    const pack=await this.checkedPack(await this.adapter.readBinary(version.packPath));
    if(pack.sha256!==version.packSha256)throw Error('内容包在预览之后已改变');
    const e=pack.manifest.entries.find(x=>x.versionId===version.versionId);
    if(!e||e.sha256!==version.sha256||e.path!==version.path||e.op!=='upsert')throw Error('历史内容包版本不一致');
    const raw=await pack.zip.file(e.payload).async('uint8array');
    if(await M.sha(raw)!==e.sha256)throw Error('历史内容损坏');
    return raw;
  }
  async latestPlan(){
    const catalog=await this.scanCatalog();
    const {files:local,errors}=await this.scanVault();
    const items=[];
    for(const [path,versions] of Object.entries(catalog.byPath).sort((a,b)=>a[0].localeCompare(b[0]))){
      if(M.isSyncExcludedPath(path)||this.v70Blocks?.(path))continue;
      const h=M.heads(versions);
      if(h.warnings.length)catalog.warnings.push(...h.warnings.map(error=>({file:path,error})));
      let head=h.head,equalHeads=false;
      if(h.heads.length>1&&!h.warnings.length&&!h.missingParents.length&&
         h.heads.every(v=>v.op==='upsert')){
        const sorted=[...h.heads].sort((a,b)=>a.versionId.localeCompare(b.versionId));
        if(sorted.every(v=>v.sha256===sorted[0].sha256)){head=sorted[0];equalHeads=true;}
        else if(/\.md$/i.test(path)&&sorted.every(v=>v.size<=16*1024*1024)){
          try{
            const hashes=await Promise.all(sorted.map(async v=>M.equivalentSha(await this.payload(v),path)));
            if(hashes[0]&&hashes.every(x=>x===hashes[0])){head=sorted[0];equalHeads=true;}
          }catch(_){}
        }
      }
      if((h.fork&&!equalHeads)||h.warnings.length||h.missingParents.length){
        items.push({path,status:'fork',heads:h.heads.map(x=>x.versionId),
          localHash:local[path]?.sha256||null,versions:h.heads,missingParents:h.missingParents});
        continue;
      }
      head ||=h.head;
      if(!head)continue;
      const here=local[path]?.sha256||null,known=this.state.known[path];
      let status='same',equalHash=null;
      if(errors.some(e=>e.path===path))status='local-error';
      else if(head.op==='delete'){
        const recovery=this.state.authorizedRestores?.[path];
        const keep=this.state.deletionDecisions?.[path];
        status=!here?'absent':
          (recovery?.parentVersionId===head.versionId &&
           recovery?.sha256===here && known?.op==='delete' &&
           known.versionId===head.versionId)?'local-update':
          (keep?.versionId===head.versionId && keep?.localSha256===here &&
           known?.op==='upsert' && known.versionId===head.parentVersionId)?'delete-kept':
          (known?.op==='upsert'&&known.sha256===here&&
           known.versionId===head.parentVersionId)?'delete-review':'conflict';
      }
      else if(!here){
        status=known?.op==='upsert'
          ? (known.versionId===head.versionId?'local-deleted':'conflict')
          : 'create';
      }
      else if(here===head.sha256)status='same';
      else {
        if(/\.md$/i.test(path)&&head.size<=16*1024*1024&&local[path]?.size<=16*1024*1024){
          try{
            const entry=this.vault.getAbstractFileByPath(path);
            if(entry){
              const localEq=await M.equivalentSha(await this.vault.readBinary(entry),path);
              const remoteEq=await M.equivalentSha(await this.payload(head),path);
              if(localEq&&localEq===remoteEq){status='equivalent';equalHash=remoteEq;}
            }
          }catch(_){}
        }
        if(status!=='equivalent'){
          const knownSame=known?.sha256===here||
            (known?.equivalentSha&&
              await M.equivalentSha(await this.vault.readBinary(this.vault.getAbstractFileByPath(path)),path)===known.equivalentSha);
          const currentHead=known?.versionId===head.versionId||
            (equalHeads&&h.heads.some(x=>x.versionId===known?.versionId));
          status=knownSame&&M.isAncestor(known?.versionId,head,versions)&&!currentHead?'safe-update':
            currentHead?'local-update':'conflict';
        }
      }
      items.push({path,status,localHash:here,version:head,
        equivalentHash:equalHash,equivalentHeadIds:equalHeads?h.heads.map(x=>x.versionId):null});
    }
    const counts=Object.fromEntries(['create','safe-update','same','equivalent','local-update','local-deleted',
      'delete-review','delete-kept','conflict','fork','absent','local-error'].map(k=>[k,items.filter(x=>x.status===k).length]));
    counts.byteSame=counts.same;
    counts.same+=counts.equivalent;
    return {catalog,local,items,errors,counts,signature:planSignature({items})};
  }
  async ack(v,outcome,localHash,equalHash){
    if(v.originDeviceId===this.state.deviceId)return;
    const key=this.state.groupId+'|'+v.originDeviceId+'|'+v.versionId+'|'+(v.sha256||'delete');
    const ackId=await M.sha(new TextEncoder().encode(key+'|'+outcome+'|'+this.state.deviceId));
    this.state.acks[ackId]={format:'vaultrelay.ack.v2',ackId,vaultGroupId:this.state.groupId,
      fromDeviceId:this.state.deviceId,toDeviceId:v.originDeviceId,packId:v.packId,
      versionId:v.versionId,path:v.path,contentSha256:v.sha256,outcome,
      equivalentSha256:outcome==='equivalent'?equalHash:null,
      localOriginalSha256:outcome==='equivalent'?localHash:null,createdAtUtc:utc()};
  }
  async flushAck(){await this.persist();return 0;}
  async publishInfo(){
    await this.initFolders();
    const entries=Object.entries(this.state.known).sort((a,b)=>a[0].localeCompare(b[0]));
    const versionsHash=await M.sha(new TextEncoder().encode(JSON.stringify(
      entries.map(([p,v])=>[p,v.sha256,v.versionId,v.op]))));
    const seq=(this.state.messageSeq||0)+1;
    const infoId=`${this.state.deviceId}-${String(seq).padStart(8,'0')}-${M.uid().slice(0,8)}`;
    const body={format:'vaultrelay.info.v2',vaultGroupId:this.state.groupId,
      originDeviceId:this.state.deviceId,infoId,
      deviceName:this.state.displayName||this.state.deviceId,createdAtUtc:utc(),
      lastContentAt:this.state.lastOperation?.at||0,
      knownVersionCount:entries.length,knownVersionsSha256:versionsHash,
      pendingAckCount:Object.keys(this.state.acks).length};
    await this.mk(this.paths().info);
    const name=this.paths().info+'/'+infoId+'.json';
    if(await this.adapter.exists(name))throw Error('Info 同名文件重复，拒绝覆盖');
    await this.adapter.writeBinary(name,bytesAB(new TextEncoder().encode(JSON.stringify(body))));
    this.state.messageSeq=seq;await this.persist();return name;
  }
  async safeApply(preview,{allowDeletes=false,deleteOnly=false}={}){
    if(this.busy)throw Error('已有同步操作正在执行');
    this.busy=true;
    try{
      const fresh=await this.latestPlan();
      if(fresh.catalog.warnings.length||fresh.errors.length)throw Error('存在异常或不可读文件，已阻止下载');
      if(fresh.signature!==preview.signature)throw Error('数据已变化，请重新预览后操作');
      const changed=[],errors=[];
      let created=0,updated=0,equivalent=0,deleted=0,acknowledgedDeletes=0;
      for(const item of fresh.items){
        const v=item.version;
        if(M.isSyncExcludedPath(item.path)||M.isSyncExcludedPath(v?.path))continue;
        if(!v)continue;
        if(deleteOnly&&!['delete-review','absent'].includes(item.status))continue;
        try{
          assertVaultContentDestination(this.vault,item.path);
          assertVaultContentDestination(this.vault,v.path);
          if((item.status==='delete-review'||item.status==='absent') && v.op==='delete'){
            if(item.status==='delete-review'){
              if(!allowDeletes)continue; // Physical deletion ALWAYS requires opt-in.
              const original=this.vault.getAbstractFileByPath(item.path);
              if(!original||original.children)throw Error('删除前目标已变化，停止');
              const originalBytes=M.bytes(await this.vault.readBinary(original));
              if(await M.sha(originalBytes)!==item.localHash)
                throw Error('删除前 SHA 不一致，停止');
              // Save verified private backup before removing a formal note.
              const backup=`${this.paths().backup}/${M.stamp()}-${M.uid()}/${item.path}`;
              await this.mk(backup.split('/').slice(0,-1).join('/'));
              if(await this.adapter.exists(backup))throw Error('安全备份路径已存在');
              await this.adapter.writeBinary(backup,bytesAB(originalBytes));
              if(await M.sha(await this.adapter.readBinary(backup))!==item.localHash)
                throw Error('安全备份 SHA 检查失败');
              const still=this.vault.getAbstractFileByPath(item.path);
              if(!still||await M.sha(await this.vault.readBinary(still))!==item.localHash)
                throw Error('删除前本机文件发生变化');
              assertVaultContentDestination(this.vault,item.path);
              if(typeof this.vault.delete==='function')
                await this.vault.delete(still); // Keep Obsidian metadata/cache in sync.
              else await this.adapter.remove(item.path); // Offline adapter harness.
              if(await this.adapter.exists(item.path))throw Error('删除后文件仍存在');
              deleted++;
              changed.push({path:item.path,action:'delete',backup});
            }else{
              // A device that never received the old file can accept its
              // deletion head without restoring a now-obsolete payload.
              if(await this.adapter.exists(item.path))
                throw Error('文件新出现，删除状态待重新核对');
              acknowledgedDeletes++;
            }
            this.state.known[item.path]={op:'delete',sha256:null,
              versionId:v.versionId,at:v.eventAtUtc};
            await this.ack(v,item.status==='absent'?'same':'applied',item.localHash,null);
            await this.persist();
            continue;
          }
          if(item.status==='same'||item.status==='equivalent'){
            this.state.known[item.path]={op:v.op,sha256:v.sha256,versionId:v.versionId,at:v.eventAtUtc,
              localSha:item.localHash,equivalentSha:item.status==='equivalent'?item.equivalentHash:null,
              equivalentHeads:item.equivalentHeadIds};
            if(item.status==='equivalent')equivalent++;
            await this.ack(v,item.status==='equivalent'?'equivalent':'same',item.localHash,item.equivalentHash);
            continue;
          }
          if(item.status!=='create'&&item.status!=='safe-update')continue;
          const current=this.vault.getAbstractFileByPath(item.path);
          const currentSha=current?await M.sha(await this.vault.readBinary(current)):null;
          if(currentSha!==item.localHash)throw Error('写入之前本机笔记已变化，跳过');
          const bytes=await this.payload(v);
          const parent=item.path.split('/').slice(0,-1).join('/');
          if(parent)await this.mkVault(parent);
          let versionBackup=null;
          if(item.status==='safe-update'){
            const old=await this.vault.readBinary(current);
            const dest=`${this.paths().backup}/${M.stamp()}-${M.uid()}/${item.path}`;
            await this.mk(dest.split('/').slice(0,-1).join('/'));
            await this.adapter.writeBinary(dest,bytesAB(old));
            if(await M.sha(await this.adapter.readBinary(dest))!==item.localHash)
              throw Error('安全更新备份 SHA 校验失败');
            versionBackup=dest;
            await VR761Vault.modify(this.vault,current,bytes);
            updated++;
          }else{
            if(await this.adapter.exists(item.path))throw Error('文件刚刚被创建，拒绝覆盖');
            await VR761Vault.create(this.vault,item.path,bytes);
            created++;
          }
          if(await M.sha(await this.adapter.readBinary(item.path))!==v.sha256)
            throw Error('文件写入后 SHA-256 校验失败');
          this.state.known[item.path]={op:v.op,sha256:v.sha256,
            equivalentSha:await M.equivalentSha(bytes,item.path),
            versionId:v.versionId,at:v.eventAtUtc};
          await this.ack(v,'applied',null,null);
          changed.push({path:item.path,action:item.status,backup:versionBackup});
          await this.persist();
        }catch(err){errors.push({path:item.path,error:String(err.message||err)});}
      }
      // ACKs are delivery receipts, not forged by the sender.
      let ackFiles=0;
      try{ackFiles=await this.flushAck();}catch(err){errors.push({path:'回执',error:String(err.message||err)});}
      this.state.lastOperation={kind:'android-download',at:Date.now(),
        created,updated,deleted,acknowledgedDeletes,errors:errors.length};
      try{await this.publishInfo();}catch(err){errors.push({path:'info',error:String(err.message||err)});}
      await this.persist();
      return {created,updated,deleted,acknowledgedDeletes,equivalent,changed,errors,ackFiles};
    }finally{this.busy=false;}
  }
  async previewUpload(){
    const plan=await (this._v605BaseLatest||this.latestPlan.bind(this))();
    const byPath=M.obj();
    for(const i of plan.items)byPath[i.path]=i;
    const local=await this.scanVault();
    const ready=[],blocked=[],unchanged=[],republishable=[],deletions=[];
    for(const item of plan.items){
      if(item.status!=='local-deleted'||M.isSyncExcludedPath(item.path)||this.vrLocalPrivacyDeletion?.(item.path,this.state.known[item.path]))continue;
      const known=this.state.known[item.path],head=item.version;
      if(!known || known.op!=='upsert'||!head||
         known.versionId!==head.versionId || head.op!=='upsert')continue;
      deletions.push({path:item.path,op:'delete',size:0,sha256:null,
        parentVersionId:known.versionId,baseSha256:known.sha256});
    }
    for(const [path,f] of Object.entries(local.files).sort((a,b)=>a[0].localeCompare(b[0]))){
      if(M.isSyncExcludedPath(path)||this.v70Blocks?.(path))continue;
      const remote=byPath[path],known=this.state.known[path];
      if(!remote){
        if(known){ // Outbox package may have been moved away after a previous export.
          if(known.sha256===f.sha256){unchanged.push(path);continue;}
          blocked.push({path,reason:'已记录旧版本，但本机交换区缺少历史 ZIP；先导入群组历史'});
          continue;
        }
        ready.push({path,...f,parentVersionId:null,baseSha256:null});
        continue;
      }
      if(['same','equivalent'].includes(remote.status)){
        unchanged.push(path);
        if(remote.version?.op==='upsert'&&remote.localHash===f.sha256)
          republishable.push({path,sha256:f.sha256,versionId:remote.version.versionId});
        continue;
      }
      if(remote.status==='local-update'&&known?.versionId===remote.version?.versionId){
        if(known.op==='delete'){
          const authority=this.state.authorizedRestores?.[path];
          if(authority?.parentVersionId!==known.versionId||authority.sha256!==f.sha256){
            blocked.push({path,reason:'恢复版本缺少本机明确授权或文件已变化'});continue;
          }
        }
        ready.push({path,...f,parentVersionId:known.versionId,baseSha256:known.sha256});continue;
      }
      blocked.push({path,reason:`状态 ${remote.status}：禁止自动发布，以免覆盖分叉历史`});
    }
    deletions.sort((a,b)=>a.path.localeCompare(b.path));
    return {ready,blocked,unchanged,republishable,deletions,errors:local.errors,
      catalogWarnings:plan.catalog.warnings,catalogCount:plan.catalog.count,
      fingerprint:JSON.stringify({
        upserts:ready.map(x=>[x.path,x.sha256,x.parentVersionId,x.baseSha256]),
        same:republishable.map(x=>[x.path,x.sha256,x.versionId]),
        deletes:deletions.map(x=>[x.path,x.parentVersionId,x.baseSha256])
      })};
  }
  async safeExport(preview,{allowInitial=false,allowDeletes=false,selectedPaths=null,republishSame=false,onlyDeletions=false,expectedSelectedHashes=null,recoveryLinks=null}={}){
    if(this.busy)throw Error('已有同步操作正在执行');
    this.busy=true;
    try{
      const fresh=await this.previewUpload();
      if(fresh.fingerprint!==preview.fingerprint)throw Error('本机文件或历史发生变化，请重新预览');
      if(fresh.errors.length||fresh.catalogWarnings.length)throw Error('存在异常文件或损坏 ZIP，已停止上传');
      if(!fresh.catalogCount&&!Object.keys(this.state.known).length&&!allowInitial)
        throw Error('尚未导入任何群组历史：如果是首次创建新群组，需要在界面明确确认初次发布；加入已有群组请先导入历史 ZIP');
      await this.initFolders();
      const groups=[];let g=[],size=0;
      if(onlyDeletions&&!allowDeletes)throw Error('发布删除版本需要单独确认');
      let approved=onlyDeletions?[...fresh.deletions]:[...fresh.ready.map(x=>({...x,op:'upsert'})),
        ...(allowDeletes?fresh.deletions:[])];
      if(selectedPaths!==null){
        if(!Array.isArray(selectedPaths)||selectedPaths.length<1||selectedPaths.length>20000||allowDeletes&&!onlyDeletions)
          throw Error(onlyDeletions?'本机删除候选无效，需重新预览':'选择性增量只允许 1–25 个明确选中的新增或重新发布文件，不允许隐式删除');
        const selected=new Set(selectedPaths);
        if(selected.size!==selectedPaths.length)throw Error('选择性路径重复');
        if(onlyDeletions){
          const byDelete=new Map(fresh.deletions.map(x=>[x.path,x]));
          approved=[];
          for(const path of selectedPaths){
            const deletion=byDelete.get(path);if(!deletion)throw Error('本机删除候选已变化，请重新预览：'+path);
            approved.push(deletion);
          }
        }else{
        const byReady=new Map(fresh.ready.map(x=>[x.path,x]));
        const byPlan=new Map((await (this._v605BaseLatest||this.latestPlan.bind(this))()).items.map(x=>[x.path,x]));
        const scanned=await this.scanVault();
        approved=[];
        for(const path of selectedPaths){
          if(M.isSyncExcludedPath(path))throw Error('内部目录不可导出');
          M.safePath(path);
          const ready=byReady.get(path),resolution=recoveryLinks?.get(path)?.reviewResolution;
          if(resolution){
            const versions=(await this.scanCatalog()).byPath[path]||[];
            const parent=versions.find(v=>v.versionId===resolution.versionId&&v.op==='upsert'&&v.sha256===resolution.sha256);
            const file=scanned.files[path];
            if(!parent||!file||file.sha256!==parent.sha256||file.sha256!==expectedSelectedHashes?.get(path)||
               (recoveryLinks.get(path).mergeParents||[]).some(id=>!versions.some(v=>v.versionId===id)))
              throw Error('冲突正文或历史已变化，请重新审核：'+path);
            approved.push({path,size:file.size,sha256:file.sha256,parentVersionId:parent.versionId,baseSha256:parent.sha256,op:'upsert'});
            continue;
          }
          if(expectedSelectedHashes&&scanned.files[path]?.sha256!==expectedSelectedHashes.get(path))
            throw Error('文件已变化，请重新比对：'+path);
          if(ready){approved.push({...ready,op:'upsert'});continue;}
          if(!republishSame)throw Error('当前没有待发布的本机更改：'+path);
          const item=byPlan.get(path),known=this.state.known[path],f=scanned.files[path];
          const recovery=recoveryLinks?.get(path);
          if(recovery?.archivedHead&&item?.version?.versionId===recovery.parentVersionId&&item.version.op==='upsert'&&!known&&f&&f.sha256===item.localHash&&['same','create','safe-update'].includes(item.status)){
            approved.push({path,size:f.size,sha256:f.sha256,parentVersionId:item.version.versionId,baseSha256:item.version.sha256,op:'upsert'});continue;
          }
          if(!item||!['same','equivalent'].includes(item.status)||item.version?.op!=='upsert'||
             !known||known.op!=='upsert'||known.versionId!==item.version.versionId||
             !f||f.sha256!==item.localHash||known.sha256!==item.version.sha256)
            throw Error('已知版本或 SHA 不一致，无法重新发布：'+path);
          const matching=fresh.republishable.find(entry=>entry.path===path);
          if(!matching||matching.sha256!==f.sha256||matching.versionId!==known.versionId)
            throw Error('已一致文件在预览后发生变化：'+path);
          approved.push({path,size:f.size,sha256:f.sha256,
            parentVersionId:known.versionId,baseSha256:known.sha256,op:'upsert'});
        }
        }
      }
      if(recoveryLinks){
        for(const item of approved){
          const links=recoveryLinks.get(item.path);
          if(!links||links.parentVersionId!==(item.parentVersionId||null))
            throw Error('恢复版本的前序已变化：'+item.path);
          item.mergeParents=links.mergeParents;
        }
      }
      // All snapshot candidates (including deletions) are checked immediately
      // before writing immutable content packs.
      for(const x of approved){
        if(M.isSyncExcludedPath(x.path))throw Error('内部目录禁止生成删除版本');
        M.safePath(x.path);
        if(x.op==='upsert'&&x.size>32*1024*1024)
          throw Error('移动端单文件最多导出 32 MiB：'+x.path);
        if(g.length&&(g.length>=30||size+x.size>8*1024*1024)){groups.push(g);g=[];size=0;}
        g.push(x);size+=x.size;
      }
      if(g.length)groups.push(g);
      const files=[];
      for(const group of groups){
        const packId=M.uid(),seq=(this.state.seq||0)+1,zip=new this.zip(),entries=[];
        for(const x of group){
          const n=String(entries.length+1).padStart(4,'0');
          const e={path:x.path,versionId:`${packId}:${n}`,parentVersionId:x.parentVersionId,
            mergeParents:x.mergeParents||[],op:x.op,eventAtUtc:utc(),baseSha256:x.baseSha256,
            sha256:null,size:0,payload:null};
          if(x.op==='delete'){
            // Explicit confirmation plus race check: never invent deletion for
            // a newly recreated file or for a changed known-version head.
            if(this.vault.getAbstractFileByPath(x.path)||
               await this.adapter.exists(x.path))throw Error('文件已重新出现，停止删除发布：'+x.path);
            const known=this.state.known[x.path];
            if(!known||known.op!=='upsert'||known.versionId!==x.parentVersionId||
               known.sha256!==x.baseSha256)
              throw Error('删除候选历史已变化，请重新预览：'+x.path);
          }else{
            const file=this.vault.getAbstractFileByPath(x.path);
            if(!file)throw Error('文件已经不存在：'+x.path);
            const raw=M.bytes(await this.vault.readBinary(file));
            if(await M.sha(raw)!==x.sha256)throw Error('文件已变化，停止打包：'+x.path);
            e.sha256=x.sha256;e.size=raw.length;e.payload=`files/${n}.bin`;
            zip.file(e.payload,raw,{binary:true,compression:'DEFLATE',compressionOptions:{level:3}});
          }
          entries.push(e);
        }
        const manifest={format:'vaultrelay.content.v2',vaultGroupId:this.state.groupId,
          packId,originDeviceId:this.state.deviceId,originName:this.state.displayName||this.state.deviceId,
          originSeq:seq,createdAtUtc:utc(),entries};
        M.manifest(manifest,this.state.groupId);
        zip.file(VR_CONTENT_MANIFEST,JSON.stringify(manifest,null,2));
        const data=M.bytes(await zip.generateAsync({type:'uint8array',compression:'DEFLATE',
          compressionOptions:{level:3}}));
        const name=`${M.stamp()}__${this.state.deviceId}__${String(seq).padStart(8,'0')}__${packId.slice(0,8)}.zip`;
        await this.checkedPack(data,{filename:name});
        const out=this.paths().outbox+'/'+name;
        if(await this.adapter.exists(out))throw Error('同名 ZIP 已存在，拒绝覆盖');
        await this.adapter.writeBinary(out,bytesAB(data));
        const check=await this.checkedPack(await this.adapter.readBinary(out),{filename:name});
        if(check.manifest.packId!==packId)throw Error('生成的 ZIP 验证失败');
        // The exact pre-export known state is kept for a manual, guarded
        // withdrawal before a locally generated pack is handed to Baidu.
        // Historical pre-4.0.14 packs do NOT receive this trusted marker.
        const rollbackEntries=entries.map(e=>({
          path:e.path,versionId:e.versionId,
          previous:this.state.known[e.path]?
            JSON.parse(JSON.stringify(this.state.known[e.path])):null
        }));
        this.state.localDraftPacks[name]={
          packId,sha256:check.sha256,createdAtUtc:manifest.createdAtUtc,
          status:'local',entries:rollbackEntries
        };
        this.state.seq=seq;
        for(const e of entries){
          let equivalentSha=null;
          if(e.op==='upsert'){
            const f=this.vault.getAbstractFileByPath(e.path);
            equivalentSha=await M.equivalentSha(await this.vault.readBinary(f),e.path);
          }
          this.state.known[e.path]={op:e.op,sha256:e.sha256,versionId:e.versionId,
            equivalentSha,at:e.eventAtUtc};
          if(this.state.authorizedRestores?.[e.path])delete this.state.authorizedRestores[e.path];
        }
        this.state.lastOperation={kind:'android-export',at:Date.now(),zip:name};
        await this.persist();
        files.push({name,path:out,count:entries.length,size:data.length,
          deleted:entries.filter(e=>e.op==='delete').length});
      }
      if(files.length)await this.publishInfo();
      return {files,deleted:files.reduce((sum,f)=>sum+(f.deleted||0),0),
        skippedDeletes:allowDeletes?0:fresh.deletions.length,
        skipped:fresh.unchanged.length,blocked:fresh.blocked};
    }finally{this.busy=false;}
  }
}
module.exports={MobileEngine,TRANSFER,LIMIT_ZIP};

return module.exports;})();
// END ORIGINAL batch_VRMobileEngine
return {...VRMobileEngine,core:VRMobileCore};}
// BEGIN ORIGINAL batch_physical
  function physical(p,relative){
    if(!OBS.Platform.isDesktopApp)return;
    const fs=require('node:fs'),n=require('node:path'),a=p.app.vault.adapter,base=a.getBasePath?.()||a.basePath;
    if(!n.isAbsolute(base||''))throw Error('知识库真实路径不可验证');
    const root=fs.realpathSync(base),target=n.resolve(root,...relative.split('/'));
    if(!target.startsWith(root+n.sep))throw Error('文件路径超出知识库');
    let cursor=root;
    for(const part of n.relative(root,target).split(n.sep)){cursor=n.join(cursor,part);const st=fs.lstatSync(cursor,{throwIfNoEntry:false});if(st&&(st.isSymbolicLink()||n.resolve(fs.realpathSync(cursor)).toLowerCase()!==n.resolve(cursor).toLowerCase()))throw Error('文件路径包含链接或重定向');}
  }
// END ORIGINAL batch_physical
const selection=(()=>{
// BEGIN ORIGINAL batch_listSelection
  function selection(size){
    const selected=new Set();let anchor=null;
    return {selected,resetAnchor(){anchor=null;},toggle(i,on,shift=false,order=null){
      const from=order?order.indexOf(anchor):anchor,to=order?order.indexOf(i):i;
      const ids=shift&&from!==null&&from>=0&&to>=0
        ?order?order.slice(Math.min(from,to),Math.max(from,to)+1):Array.from({length:Math.abs(to-from)+1},(_,n)=>Math.min(from,to)+n)
        :[i];
      for(const id of ids)if(on)selected.add(id);else selected.delete(id);
      anchor=i;
    },all(on){selected.clear();if(on)for(let n=0;n<size;n++)selected.add(n);anchor=null;},
      invert(){for(let n=0;n<size;n++)if(selected.has(n))selected.delete(n);else selected.add(n);anchor=null;}};
  }
// END ORIGINAL batch_listSelection
return selection;})();
// BEGIN ORIGINAL batch_nativePlanSignature
function planSignature(plan){return JSON.stringify(plan.items.map(x=>[x.path,x.status,x.localHash||null,x.version?.versionId||null,x.version?.sha256||null,x.version?.packSha256||null,x.heads||null]));}
// END ORIGINAL batch_nativePlanSignature
return {desktop,mobile,physical,selection,assertContent:assertVaultContentDestination,planSignature};
})();

const { Notice, Plugin, TFile } = require('obsidian');

const NOTE = 'Vault Relay MD 实验.md';
const TRANSFER = 'Vault Relay MD 实验-传输.zip';
const MAX_NOTE = 2 * 1024 * 1024;
const MAX_ARCHIVE = 4 * 1024 * 1024;
const SYNC = 'sync-inventory.json';
const PACKAGE = 'vaultrelay-package.json';
const CONTENT = 'content/notes.zip';
const MAX_SYNC = 16 * 1024;
const BASIC_FIELDS = ['groupId', 'deviceId', 'deviceShortName', 'groupShortName'];
const TEST_BASIC = {
  groupId: 'vg-0123456789abcdef0123456789abcdef',
  deviceId: 'vr-0123456789abcdef',
  deviceShortName: 'Win1',
  groupShortName: 'Grp1',
};
const SHARED_FIXTURE = 'markdown-note-relay-fixed-identity-v1';
const TEST_RECEIVER = 'vr-1111111111111111';
// Explicit synthetic input at the original registration unit's boundary.
// No signature verification, authentication or trust is implied by this fixture.
const TEST_SHARED_IDENTITY = {
  id: 'markdown-note-relay-fixed-public-id', name: '固定测试发送设备',
  card: {groupId: TEST_BASIC.groupId, deviceId: TEST_BASIC.deviceId},
};
const TEST_SHARED_BASIC = {
  ...TEST_BASIC, groupName: '公共资料实验群组',
  downloadPath: '/_pcs_.workspace/MarkdownNoteRelay/Test',
  uploadDirectory: {space: 'main', path: '/MarkdownNoteRelay/Transfer'}, managed: true,
};

function readSharedExperiment(inventory) {
  if (inventory.sharedInfoExperiment === undefined) return null;
  if (inventory.format !== 'vaultrelay.vault-inventory.v1' ||
      inventory.sharedInfoExperiment !== SHARED_FIXTURE ||
      inventory.groupId !== TEST_BASIC.groupId || inventory.deviceId !== TEST_BASIC.deviceId) {
    throw new Error('公共资料实验只接受明确标注的固定测试身份。');
  }
  return OriginalSharedInfo.parsePublic(inventory, TEST_SHARED_IDENTITY);
}

function readBasicInfo(inventory) {
  if (!BASIC_FIELDS.some(field => Object.hasOwn(inventory, field))) return {};
  if (typeof inventory.groupId !== 'string' || !/^vg-[a-z0-9]{16,40}$/.test(inventory.groupId) ||
      typeof inventory.deviceId !== 'string' || !/^vr-[a-z0-9]{16,64}$/.test(inventory.deviceId) ||
      typeof inventory.deviceShortName !== 'string' || !/^[A-Z][a-z]{1,2}[0-9]$/.test(inventory.deviceShortName) ||
      typeof inventory.groupShortName !== 'string' || !/^[A-Z][a-z]{1,2}[0-9]$/.test(inventory.groupShortName)) {
    throw new Error('同步清单中的测试设备、群组 ID 或简称格式无效。');
  }
  return Object.fromEntries(BASIC_FIELDS.map(field => [field, inventory[field]]));
}

async function sha256(bytes) {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');
}

function assertMarkdownDestination(path, vault) {
  if (typeof path !== 'string' || !/\.md$/i.test(path) ||
      /[<>:"\\|?*\u0000-\u001f\u007f]/.test(path)) {
    throw new Error('导入位置必须是知识库内的 Markdown 相对路径。');
  }
  const parts = path.split('/');
  if (parts.some(part => !part || part.startsWith('.') || /[. ]$/.test(part) ||
      /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part))) {
    throw new Error('导入路径包含不允许的目录或文件名。');
  }
  const lower = path.toLowerCase();
  for (const config of ['.obsidian', vault.configDir || '.obsidian']) {
    const prefix = config.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
    if (lower === prefix || lower.startsWith(prefix + '/')) {
      throw new Error('不能写入 Obsidian 配置目录或插件目录。');
    }
  }
}

async function readBounded(entry, limit, label) {
  return new Promise((resolve, reject) => {
    const stream = entry.internalStream('uint8array');
    const chunks = [];
    let size = 0;
    stream.on('data', chunk => {
      size += chunk.byteLength;
      if (size > limit) {
        stream.pause();
        reject(new Error(`${label}超过大小上限。`));
      } else chunks.push(chunk);
    });
    stream.on('error', reject);
    stream.on('end', () => {
      const result = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.byteLength; }
      resolve(result);
    });
    stream.resume();
  });
}

async function readNoteArchive(raw) {
  if (!raw.byteLength || raw.byteLength > MAX_ARCHIVE) throw new Error('ZIP 文件过大或为空。');
  const zip = await Zip.loadAsync(raw, { createFolders: false });
  if (zip.file(PACKAGE)) return readSignedArchive(raw);
  const entries = Object.values(zip.files);
  const sync = zip.file(SYNC);
  const notes = entries.filter(entry => entry.name !== SYNC);
  const entry = notes[0];
  if (notes.length !== 1 || entries.length !== (sync ? 2 : 1) ||
      entries.some(item => item.dir || item.unsafeOriginalName && item.unsafeOriginalName !== item.name)) {
    throw new Error('ZIP 必须包含一篇 Markdown 笔记，可附带 sync-inventory.json。');
  }
  assertMarkdownDestination(entry.name, {});
  let destination = entry.name;
  let record;
  let basic = {};
  let expectedSize;
  let sharedRecord = null;
  if (sync) {
    const rawInventory = await readBounded(sync, MAX_SYNC, '同步清单');
    let inventory = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(rawInventory));
    if (inventory?.format === 'vaultrelay.vault-inventory.v1') {
      // Execute the unchanged production parser; no identity or trust is granted.
      inventory = await OriginalSyncReader.parse(rawInventory);
      expectedSize = inventory.files[0]?.size;
    } else if (inventory?.format !== 'markdown-note-relay-sync' || inventory.version !== 1) {
      throw new Error('同步清单格式或笔记路径不匹配。');
    }
    record = inventory?.files?.[0];
    if (!Array.isArray(inventory.files) || inventory.files.length !== 1 ||
        record?.path !== entry.name || typeof record.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(record.sha256)) {
      throw new Error('同步清单格式或笔记路径不匹配。');
    }
    basic = readBasicInfo(inventory);
    sharedRecord = readSharedExperiment(inventory);
    destination = record.path;
  }
  const bytes = await readBounded(entry, MAX_NOTE, '笔记正文');
  if (expectedSize !== undefined && bytes.byteLength !== expectedSize) throw new Error('同步清单与笔记正文大小不匹配。');
  if (record && await sha256(bytes) !== record.sha256) throw new Error('同步清单与笔记正文校验值不匹配。');
  return {
    path: destination,
    text: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes),
    syncRecord: record ? {path: record.path, sha256: record.sha256, ...basic} : null,
    sharedRecord,
  };
}

async function readSignedArchive(raw) {
  const {m, files} = OriginalEnvelope.acceptedManifest(raw, TEST_BASIC.groupId);
  if (files.get(PACKAGE).byteLength > MAX_SYNC || !m.syncInventory ||
      files.get(SYNC)?.byteLength > MAX_SYNC || m.files.length !== 1 || m.privateNotes) {
    throw new Error('签名外层实验只接受一篇 Markdown 与同步清单。');
  }
  const item = m.files[0];
  if (!item.path.startsWith('content/')) throw new Error('签名外层实验正文必须位于 content/。');
  let path = item.path.slice('content/'.length);
  let bytes = files.get(item.path);
  if (!bytes || bytes.byteLength > (item.path === CONTENT ? MAX_ARCHIVE : MAX_NOTE) || item.bytes !== bytes.byteLength ||
      typeof item.sha256 !== 'string' || await sha256(bytes) !== item.sha256) {
    throw new Error('签名外层实验正文大小或校验值不匹配。');
  }
  const inventory = await OriginalEnvelope.inspectInventory(m, files);
  if (!inventory?.identity) throw new Error('签名外层实验必须提供可验证的设备签名。');
  const originalContent = item.path === CONTENT;
  if (originalContent) {
    const preflight = await Zip.loadAsync(bytes, {createFolders: false});
    const entries = Object.values(preflight.files);
    if (entries.length > 3) throw new Error('正文 ZIP 实验只接受一篇笔记及正文清单。');
    for (const entry of entries) {
      if (entry.unsafeOriginalName && entry.unsafeOriginalName !== entry.name) throw new Error('正文 ZIP 路径不安全。');
      if (!entry.dir) await readBounded(entry, entry.name === 'vaultrelay-content.json' ? MAX_SYNC : MAX_NOTE, '正文 ZIP 条目');
    }
    const pack = await OriginalContent.read(bytes, m.groupId);
    const inner = pack.manifest, entry = inner.entries[0];
    if (inner.originDeviceId !== m.nativeSenderDeviceId || inner.entries.length !== 1 || entry.op !== 'upsert') {
      throw new Error('正文 ZIP 实验只接受同一发送设备的一篇普通笔记。');
    }
    path = entry.path;
    bytes = await pack.zip.file(entry.payload).async('uint8array');
    if (bytes.byteLength > MAX_NOTE) throw new Error('笔记正文超过 2 MiB。');
  }
  assertMarkdownDestination(path, {});
  const doc = inventory.doc, record = doc.files[0];
  if (doc.files.length !== 1 || record.path !== path || record.size !== bytes.byteLength || record.sha256 !== await sha256(bytes)) {
    throw new Error('签名同步清单与 Markdown 正文不匹配。');
  }
  const basic = readBasicInfo(doc);
  return {path, text: new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(bytes),
    syncRecord: {path, sha256: record.sha256, ...basic},
    sharedRecord: inventory.shared, sharedIdentity: inventory.identity,
    originalContent, contentBytes: originalContent ? bytes : null};
}

async function contentArchive(bytes, local) {
  const packId = await sha256(bytes);
  const manifest = {
    format: 'vaultrelay.content.v2', vaultGroupId: TEST_BASIC.groupId,
    originDeviceId: local.deviceId, originName: TEST_SHARED_IDENTITY.name, originSeq: 1,
    packId, createdAtUtc: '1980-01-01T00:00:00.000Z',
    entries: [{path: NOTE, versionId: packId + ':0001', parentVersionId: null,
      eventAtUtc: '1980-01-01T00:00:00.000Z', baseSha256: null,
      op: 'upsert', size: bytes.byteLength, sha256: packId, payload: 'files/0001.bin'}],
  };
  const zip = new Zip(), options = {date: new Date(1980, 0, 1), createFolders: false};
  zip.file('vaultrelay-content.json', JSON.stringify(manifest), options);
  zip.file('files/0001.bin', bytes, options);
  return zip.generateAsync({type: 'uint8array', compression: 'DEFLATE', compressionOptions: {level: 3}});
}

module.exports = class MarkdownTransferExperiment extends Plugin {
  async onload() {
    const stored = await this.loadData();
    this.data = stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.zip';
    picker.hidden = true;
    document.body.appendChild(picker);
    this.register(() => picker.remove());
    this.registerDomEvent(picker, 'change', () => {
      const file = picker.files?.[0];
      picker.value = '';
      if (file) void this.run(() => this.importArchive(file));
    });

    this.addCommand({
      id: 'export-markdown-change',
      name: 'ZIP 实验：导出笔记变更',
      callback: () => void this.run(() => this.exportArchive()),
    });
    this.addCommand({
      id: 'open-baidu-drive',
      name: 'ZIP 实验：打开百度网盘上传或下载',
      callback: () => window.open('https://pan.baidu.com/disk/main', '_blank', 'noopener,noreferrer'),
    });
    this.addCommand({
      id: 'import-markdown-change',
      name: 'ZIP 实验：选择下载的 ZIP 并直接导入',
      callback: () => picker.click(),
    });
  }

  async run(action) {
    if (this.busy) {
      new Notice('上一次操作还在进行。');
      return;
    }
    this.busy = true;
    try {
      new Notice(await action());
    } catch (error) {
      new Notice(`ZIP 实验失败：${error.message}`);
    } finally {
      this.busy = false;
    }
  }

  async exportArchive() {
    const vault = this.app.vault;
    const note = vault.getAbstractFileByPath(NOTE);
    if (!(note instanceof TFile)) throw new Error(`请在知识库根目录创建 ${NOTE}`);
    const text = await vault.read(note);
    const bytes = new TextEncoder().encode(text);
    if (bytes.byteLength > MAX_NOTE) throw new Error('笔记正文超过 2 MiB。');
    const local = await this.signedExperimentIdentity();
    const basic = {...TEST_BASIC, deviceId: local.deviceId};
    const records = [{path: NOTE, size: bytes.byteLength, sha256: await sha256(bytes), mtimeMs: null, versionId: null, knownOp: null}];
    const inventory = {
      format: 'vaultrelay.vault-inventory.v1', schema: 1, ...basic,
      createdAt: '1980-01-01T00:00:00.000Z', vaultName: 'Markdown Note Relay experiment',
      fileCount: 1, totalBytes: bytes.byteLength,
      contentFingerprint: await OriginalSyncReader.fingerprint(records), files: records, errors: [],
      deviceIdentity: {id: local.publicId, name: TEST_SHARED_IDENTITY.name},
      sharedBasic: {...TEST_SHARED_BASIC, deviceId: local.deviceId},
    };
    const inventoryBytes = new TextEncoder().encode(JSON.stringify(inventory));
    // Preserve the already-tested empty-note path; the unchanged original reader rejects empty ZIP payloads.
    const contentPath = bytes.byteLength ? CONTENT : 'content/' + NOTE;
    const packedContent = bytes.byteLength ? await contentArchive(bytes, local) : bytes;
    const manifest = {
      format: 'vault-relay-transport-envelope', schema: 1, groupId: TEST_BASIC.groupId,
      bundleId: 'br-markdown-note-relay-experiment', createdAt: '1980-01-01T00:00:00.000Z',
      nativeSenderDeviceId: local.deviceId, transportDeviceId: local.deviceId,
      files: [{path: contentPath, bytes: packedContent.byteLength, sha256: await sha256(packedContent)}],
      syncInventory: {path: SYNC, bytes: inventoryBytes.byteLength, sha256: await sha256(inventoryBytes), sequence: 1, previous: null},
    };
    const existing = vault.getAbstractFileByPath(TRANSFER);
    if (existing && !(existing instanceof TFile)) throw new Error(`${TRANSFER} 已被文件夹占用。`);
    if (existing) {
      const old = new Uint8Array(await vault.readBinary(existing));
      try {
        const {m, files} = OriginalEnvelope.acceptedManifest(old, TEST_BASIC.groupId);
        const {deviceSignature, ...body} = m;
        if (JSON.stringify(body) === JSON.stringify(manifest) &&
            files.get(SYNC)?.every((value, i) => value === inventoryBytes[i]) &&
            files.get(SYNC)?.byteLength === inventoryBytes.byteLength &&
            files.get(contentPath)?.byteLength === packedContent.byteLength &&
            files.get(contentPath)?.every((value, i) => value === packedContent[i])) {
          await readSignedArchive(old);
          return '正文没有变化，沿用上次导出文件。';
        }
      } catch (_) { /* A previous experiment archive is replaced by a new valid export. */ }
    }
    await OriginalEnvelope.signEnvelope({data: {v73Identity: local}}, manifest);
    const raw = OriginalEnvelope.zipEncode([
      {name: PACKAGE, data: new TextEncoder().encode(JSON.stringify(manifest))},
      {name: contentPath, data: packedContent}, {name: SYNC, data: inventoryBytes},
    ]);
    if (raw.byteLength > MAX_ARCHIVE) throw new Error('ZIP 文件超过 4 MiB。');
    const buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
    if (existing) await vault.modifyBinary(existing, buffer);
    else await vault.createBinary(TRANSFER, buffer);
    return `已导出 ${TRANSFER}，可以上传。`;
  }

  async signedExperimentIdentity() {
    if (this.data.signedIdentityExperiment) {
      const saved = this.data.signedIdentityExperiment;
      const parsed = await OriginalEnvelope.readIdentity(saved.publicId, TEST_BASIC.groupId);
      if (parsed.card.deviceId !== saved.deviceId) throw new Error('签名实验设备身份不一致。');
      return saved;
    }
    if (!this._signedIdentityTask) {
      this._signedIdentityTask = (async () => {
        const local = await OriginalEnvelope.createIdentity();
        const next = {...this.data, signedIdentityExperiment: local};
        await this.saveData(next);
        this.data = next;
        return local;
      })();
    }
    try { return await this._signedIdentityTask; }
    finally { this._signedIdentityTask = null; }
  }

  async importArchive(file) {
    if (!/\.zip$/i.test(file.name)) throw new Error('请选择 ZIP 文件。');
    if (file.size > MAX_ARCHIVE) throw new Error('ZIP 文件超过 4 MiB。');
    const {path, text, syncRecord, sharedRecord, sharedIdentity, originalContent, contentBytes} = await readNoteArchive(await file.arrayBuffer());
    const changed = originalContent ? await this.writeOriginalMarkdown(path, contentBytes) : await this.writeMarkdown(path, text);
    if (syncRecord && ['path', 'sha256', ...BASIC_FIELDS].some(field =>
        this.data.lastImportedSync?.[field] !== syncRecord[field])) {
      const next = {...this.data, lastImportedSync: syncRecord};
      try {
        await this.saveData(next);
        this.data = next;
      } catch (error) {
        throw new Error(`笔记已处理，但同步测试记录未保存：${error.message}`);
      }
    }
    if (sharedRecord) await this.recordSharedInfo(sharedRecord, sharedIdentity);
    return changed ? `已导入 ${path}。` : '正文相同，已跳过。';
  }

  async recordSharedInfo(record, identity = TEST_SHARED_IDENTITY) {
    const previous = this.data.sharedInfoExperiment;
    const data = previous ? JSON.parse(JSON.stringify(previous)) : {groupId: TEST_BASIC.groupId, deviceId: TEST_RECEIVER};
    if (data.groupId !== TEST_BASIC.groupId || data.deviceId !== TEST_RECEIVER) {
      throw new Error('笔记已处理，但公共资料实验记录的固定接收身份不匹配。');
    }
    const context = {data, engine: {state: {deviceId: TEST_RECEIVER}}};
    const save = async () => {
      const rollback = OriginalSharedInfo.updateGroup(context, record);
      try {
        if (JSON.stringify(data) === JSON.stringify(this.data.sharedInfoExperiment)) return;
        const next = {...this.data, sharedInfoExperiment: data};
        await this.saveData(next);
        this.data = next;
      } catch (error) {
        rollback();
        throw error;
      }
    };
    try {
      await OriginalSharedInfo.discover(context, identity, identity.name, save);
    } catch (error) {
      throw new Error(`笔记已处理，但公共资料实验记录未保存：${error.message}`);
    }
  }

  async writeOriginalMarkdown(path, bytes) {
    const vault = this.app.vault;
    assertMarkdownDestination(path, vault);
    const parent = path.split('/').slice(0, -1).join('/');
    if (parent && !vault.getAbstractFileByPath(parent)) throw new Error('Parent folder does not exist');
    const existing = vault.getAbstractFileByPath(path);
    if (existing && !(existing instanceof TFile)) throw new Error(`${path} 已被文件夹占用。`);
    if (existing && await sha256(new Uint8Array(await vault.readBinary(existing))) === await sha256(bytes)) return false;
    const written = existing ? await OriginalContent.modify(vault, existing, bytes) : await OriginalContent.create(vault, path, bytes);
    if (await sha256(new Uint8Array(await vault.readBinary(written))) !== await sha256(bytes)) {
      throw new Error('正文已处理，但写入后 SHA-256 校验失败。');
    }
    return true;
  }

  async writeMarkdown(path, text) {
    const vault = this.app.vault;
    assertMarkdownDestination(path, vault);
    const existing = vault.getAbstractFileByPath(path);
    if (!existing) {
      await vault.create(path, text);
      return true;
    }
    if (!(existing instanceof TFile)) throw new Error(`${path} 已被文件夹占用。`);
    if (await vault.read(existing) === text) return false;
    await vault.modify(existing, text);
    return true;
  }
};

// 9.2.0 experiment assembly. Unchanged native algorithms: original-batch.js.
// Direct native content ZIPs isolate engines from 9.1 public-info/envelope/discovery additions.
const BatchRuntime=(()=>{
  const B=OriginalBatch,OBS=require('obsidian'),ROOT='VaultRelay-Transfer';
  const GROUP='vg-92000000000000000000000000000000',KEY='nativeEngineExperiment920';
  const raw=x=>new Uint8Array(x),hash=x=>OriginalEnvelope.sha256(raw(x));
  const normalize=x=>String(x).normalize('NFC').toLowerCase();
  class Context{
    constructor(plugin){this.plugin=plugin;this.app=plugin.app;}
    get data(){return this.plugin.data;}
    async persistTransport(){await this.plugin.saveData(this.data);}
    coreRoot(){return ROOT+'/internal/core/VaultRelay/'+GROUP;}
    excluded(){
      // Conservative experiment guard: protect every saved scope; never alter its policy.
      const excluded=new Set(Object.keys(this.data.localConflictBackups||{}).map(normalize));
      for(const policy of Object.values(this.data.v70PrivateNotes||{})){
        for(const p of [...(policy.notes||[]),...(policy.attachments||[]),...(policy.retainedAttachments||[])])excluded.add(normalize(p));
        for(const note of policy.notes||[])for(const target of Object.keys(this.app.metadataCache?.resolvedLinks?.[note]||{}))
          if(!/\.(md|markdown)$/i.test(target))excluded.add(normalize(target));
      }
      return excluded;
    }
    async writeInternal(target,bytes){
      if(!target.startsWith(ROOT+'/')||target.includes('\\')||target.split('/').some(x=>!x||x==='.'||x==='..'||x.startsWith('.')))throw Error('内部路径无效');
      B.assertContent(this.app.vault,target);B.physical(this,target);
      const a=this.app.vault.adapter,digest=await hash(bytes);
      await OriginalContent.folders(this.app.vault,target.split('/').slice(0,-1).join('/'));
      if(await a.exists(target)){if(await hash(await a.readBinary(target))!==digest)throw Error('同名内容不同，已保留原文件');}
      else await a.writeBinary(target,raw(bytes));
      if(await hash(await a.readBinary(target))!==digest)throw Error('文件回读校验失败');
    }
    async activateNativeEngine(){
      if(this.engine)return this.engine;
      let state=this.data[KEY];
      if(state&&state.groupId!==GROUP)throw Error('实验状态不匹配，原状态已保留');
      if(!state){
        const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
        state={schema:2,groupId:GROUP,deviceId:'vr-'+id,known:{},seq:0,messageSeq:0,syncEnabled:false};
      }
      const core=OBS.Platform.isDesktopApp?B.desktop():B.mobile(),persist=()=>this.persistTransport();
      let engine;
      if(OBS.Platform.isDesktopApp){
        const base=this.app.vault.adapter.getBasePath?.()||this.app.vault.adapter.basePath;
        if(!base)throw Error('无法取得当前知识库位置');
        const path=require('node:path'),dir=ROOT+'/internal/core';
        B.physical(this,dir);await OriginalContent.folders(this.app.vault,dir);
        state.shareRoot=path.join(base,...dir.split('/'));
        engine=new core.V2Engine({vaultPath:base,state,zip:Zip,persist});engine.vault=this.app.vault;
        for(const child of ['content','info','ack'])await OriginalContent.folders(this.app.vault,this.coreRoot()+'/'+child);
      }else engine=new core.MobileEngine({vault:this.app.vault,adapter:this.app.vault.adapter,state,zip:Zip,persist});
      engine.v70PrivatePaths=()=>this.excluded();engine.v70Blocks=p=>this.excluded().has(normalize(p));
      engine.vrLocalPrivacyDeletion=(p,known)=>!!known?.versionId&&Object.values(this.data.vrLocalDeletedVersions||{}).some(table=>table?.[p]===known.versionId);
      this.engine=engine;this.data[KEY]=state;await this.persistTransport();return engine;
    }
    async previewExport(){await this.activateNativeEngine();return this.engine.previewUpload();}
    async exportSelected(preview,paths,{deletions=false}={}){
      const e=await this.activateNativeEngine();if(!paths.length)throw Error('请选择文件');
      if(paths.some(p=>e.v70Blocks(p)))throw Error('隐私范围已变化，请重新预览');
      if(!deletions&&preview.ready.some(row=>paths.includes(row.path)&&row.size===0))throw Error('原版读取器不支持空文件；空笔记沿用基准命令');
      const result=e.safeUpload?await e.safeUpload({selectedPaths:paths,expectedFingerprint:preview.fingerprint,onlyDeletions:deletions,allowDeletes:deletions}):
        await e.safeExport(preview,{allowInitial:true,selectedPaths:paths,onlyDeletions:deletions,allowDeletes:deletions});
      const names=e.safeUpload?result.packages||[]:(result.files||[]).map(row=>row.name),files=[];
      for(const name of names){
        const source=e.safeUpload?this.coreRoot()+'/content/'+name:ROOT+'/outbox/'+name;
        const bytes=raw(await this.app.vault.adapter.readBinary(source));
        await this.inspect(bytes,name);
        await this.writeInternal(this.coreRoot()+'/content/'+name,bytes);
        const target=ROOT+'/outgoing/'+name;await this.writeInternal(target,bytes);files.push({name,bytes,path:target});
      }
      return {files,result};
    }
    async inspect(bytes,name){
      bytes=raw(bytes);
      const pack=await B.mobile().MobileEngine.prototype.checkedPack.call({state:{groupId:GROUP},zip:Zip},bytes,{filename:name});
      for(const v of pack.manifest.entries)B.assertContent(this.app.vault,v.path);
      return {bytes,name,pack};
    }
    async stage(checked){
      checked=await this.inspect(checked.bytes,checked.name);await this.activateNativeEngine();
      await this.writeInternal(this.coreRoot()+'/content/'+checked.name,checked.bytes);
      return this.engine.latestPlan();
    }
    async confirmImport(plan,{allowDeletes=false,selectedPaths=plan.items.map(row=>row.path)}={}){
      const e=await this.activateNativeEngine(),selected=new Set(selectedPaths);
      if(!selected.size||selected.size!==selectedPaths.length||[...selected].some(p=>!plan.items.some(row=>row.path===p)))throw Error('选择无效，请刷新');
      if([...selected].some(p=>e.v70Blocks(p)))throw Error('隐私范围已变化，请重新预览');
      const restrict=value=>{const items=value.items.filter(row=>selected.has(row.path));return {...value,items,signature:B.planSignature({items})};};
      const original=e.latestPlan;e.latestPlan=async()=>restrict(await original.call(e));
      try{return e.applyPlan?await e.applyPlan(restrict(plan),{allowDeletes}):await e.safeApply(restrict(plan),{allowDeletes});}
      finally{e.latestPlan=original;}
    }
  }
  function button(parent,label,fn){const b=parent.createEl('button',{text:label});b.type='button';b.addEventListener('click',()=>void Promise.resolve().then(fn).catch(e=>new OBS.Notice(e.message,7000)));return b;}
  function dialog(p,title){const m=new OBS.Modal(p.app);m.contentEl.createEl('h3',{text:title});Object.assign(m.modalEl.style,{width:'min(94vw, 1000px)',maxHeight:'90vh'});Object.assign(m.contentEl.style,{overflowY:'auto',maxHeight:'82vh'});return m;}
  async function progress(p,title,run){const m=dialog(p,title),bar=m.contentEl.createEl('progress');bar.removeAttribute('value');m.open();await new Promise(resolve=>setTimeout(resolve,0));try{return await run();}finally{m.close();}}
  function list(parent,rows,{selected=true}={}){
    const state=B.selection(rows.length);state.all(selected);let key='name',ascending=true;
    const tools=parent.createDiv(),container=parent.createDiv();let order=[];
    const paint=()=>{
      container.empty();order=rows.map((_,i)=>i).sort((a,b)=>(ascending?1:-1)*(key==='name'?String(rows[a].path||rows[a].name).localeCompare(String(rows[b].path||rows[b].name),'zh-CN',{numeric:true}):(rows[a].mtime||0)-(rows[b].mtime||0)));
      for(const i of order){const row=rows[i],section=container.createEl('section');Object.assign(section.style,{margin:'8px 0',padding:'8px',border:'1px solid var(--background-modifier-border)'});
        const toggle=button(section,(state.selected.has(i)?'✓ ':'')+(row.name||row.path),()=>{});toggle.style.color=state.selected.has(i)?'var(--text-accent)':'var(--text-muted)';toggle.setAttribute('aria-pressed',String(state.selected.has(i)));
        toggle.addEventListener('click',ev=>{state.toggle(i,!state.selected.has(i),!!ev.shiftKey,order);paint();});
        const d=section.createEl('details');d.style.marginLeft='20px';d.createEl('summary',{text:'详细内容与处理方式'});d.createEl('p',{text:row.detail||row.status||'等待选择处理'});d.createEl('p',{text:row.mtime?new Date(row.mtime).toLocaleString():'时间未提供'});
      }
    };
    button(tools,'全选',()=>{state.all(true);paint();});button(tools,'反选',()=>{state.invert();paint();});
    button(tools,'文件名排序',()=>{if(key==='name')ascending=!ascending;else{key='name';ascending=true;}paint();});button(tools,'时间排序',()=>{if(key==='time')ascending=!ascending;else{key='time';ascending=true;}paint();});
    paint();return {selected:()=>[...state.selected].map(i=>rows[i]),state};
  }
  function showPlan(p,plan){
    const m=dialog(p,'普通引擎排查：导入前预览'),c=m.contentEl,listing=c.createDiv();let current=plan,rows=list(listing,plan.items.map(r=>({...r,name:r.path})));
    const status=c.createEl('p',{text:'冲突不覆盖；本批不包含完整审核、公共资料、扫描与处理后自删。'});
    button(c,'刷新',async()=>{current=await progress(p,'正在重新比对',()=>p.engine.latestPlan());listing.empty();rows=list(listing,current.items.map(r=>({...r,name:r.path})));status.textContent=JSON.stringify(current.counts);});
    button(c,'确认导入普通新增与安全更新',async()=>{const r=await progress(p,'正在确认导入',()=>p.confirmImport(current,{selectedPaths:rows.selected().map(r=>r.path)}));status.textContent=JSON.stringify(r);});
    button(c,'确认处理删除版本',async()=>{if(!window.confirm('确认处理所选删除版本？'))return;const r=await progress(p,'正在核对删除版本',()=>p.confirmImport(current,{allowDeletes:true,selectedPaths:rows.selected().map(r=>r.path)}));status.textContent=JSON.stringify(r);});
    button(c,'关闭',()=>m.close());m.open();return m;
  }
  function pick(p){const input=document.createElement('input');input.type='file';input.accept='.zip';input.hidden=true;
    input.addEventListener('change',async()=>{const file=input.files?.[0];input.remove();if(!file)return;try{
      if(file.size>64*1024*1024)throw Error('ZIP 超过大小限制');
      const plan=await progress(p,'正在校验普通内容包',async()=>p.stage(await p.inspect(await file.arrayBuffer(),file.name)));showPlan(p,plan);
    }catch(e){new OBS.Notice(e.message,7000);}});document.body.appendChild(input);input.click();}
  async function open(p){const m=dialog(p,'Vault Relay Mix 9.2.0 · 文件引擎拆分排查'),c=m.contentEl;
    c.createEl('p',{text:'仅在测试库使用。新增入口直接交换原版内容 ZIP，使用独立实验状态；实际群组和公共设置不登记、不切换。基准三个命令保留。'});
    button(c,'选择原版内容 ZIP',()=>pick(p));
    button(c,'普通增量上传预览',async()=>{const preview=await progress(p,'正在读取本机最新状态',()=>p.previewExport());
      const n=dialog(p,'选择本次导出的普通文件'),rows=list(n.contentEl,preview.ready.map(r=>({...r,name:r.path})));
      n.contentEl.createEl('p',{text:'受保护 '+preview.blocked.length+'；未改变 '+preview.unchanged.length+'；删除待确认 '+preview.deletions.length});
      button(n.contentEl,'确认生成内容 ZIP',async()=>{const r=await progress(p,'正在生成普通内容包',()=>p.exportSelected(preview,rows.selected().map(r=>r.path)));new OBS.Notice(r.files.map(f=>f.path).join('\n')||'没有新内容',8000);});
      if(preview.deletions.length)button(n.contentEl,'预览删除版本',()=>{const d=dialog(p,'选择删除版本'),rs=list(d.contentEl,preview.deletions.map(r=>({...r,name:r.path})));button(d.contentEl,'确认生成删除版本包',async()=>{const r=await progress(p,'正在生成删除版本',()=>p.exportSelected(preview,rs.selected().map(r=>r.path),{deletions:true}));new OBS.Notice(r.files.map(f=>f.path).join('\n')||'没有新内容',8000);});d.open();});
      button(n.contentEl,'关闭',()=>n.close());n.open();
    });button(c,'关闭',()=>m.close());m.open();return m;
  }
  return {Context,open,showPlan,list,progress};
})();
const PassedBaselinePlugin=module.exports;
module.exports=class VaultRelayEngineDiagnostic extends PassedBaselinePlugin{
  async onload(){await super.onload();this.addCommand({id:'open-batch-diagnostic',name:'拆分排查：普通文件引擎',callback:()=>void BatchRuntime.open(this.batchContext()).catch(e=>new (require('obsidian').Notice)(e.message,7000))});}
  batchContext(){return this._batchContext ||= new BatchRuntime.Context(this);}
};
