PARESH CUTTER - शुरुआती Web/PWA टेस्ट बिल्ड

फाइलें:
- index.html: ऐप का पेज
- style.css: डिजाइन
- app.js: वीडियो split logic (FFmpeg.wasm)
- manifest.webmanifest: मोबाइल/लैपटॉप install जानकारी
- sw.js: बेसिक offline cache
- icons/: ऐप आइकन

जरूरी सीमाएँ:
1. यह शुरुआती prototype है, पूरी तरह tested production app नहीं।
2. पहले 10-30 सेकंड की छोटी MP4 से टेस्ट करें।
3. फिलहाल 700 MB से बड़ी फाइल रोक दी गई है; browser memory के कारण बड़ी वीडियो क्रैश हो सकती है।
4. Fast stream-copy में कट keyframe पर जा सकता है; हर पार्ट बिल्कुल चुने हुए सेकंड का होना जरूरी नहीं।
5. Android/Windows पर app install करने के लिए HTTPS hosting जरूरी है; केवल index.html पर tap करने से PWA install नहीं होगी।
6. Windows 7 पर Chrome 109 आखिरी supported version है। नई browser features और security updates उपलब्ध नहीं होंगे।
7. यह prototype background processing की गारंटी नहीं देता। ब्राउज़र बंद/फोन sleep होने पर processing रुक सकती है।
8. पहली बार FFmpeg core CDN से लोड होता है; उसके बाद ऐप को offline करने के लिए core files को भी local host/cache करना होगा।

चलाने का तरीका:
- फोल्डर को HTTPS static hosting पर upload करें (उदाहरण: GitHub Pages / Netlify)।
- वेबसाइट खोलें और छोटी MP4 चुनें।
- Part duration चुनें और START CUTTING दबाएँ।
- बने हुए प्रत्येक Part के Download link पर क्लिक करें।

यह version सभी parts को अपने आप एक ZIP में नहीं जोड़ता; हर part अलग download होता है।
