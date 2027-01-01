const STORAGE_KEY = 'yuyen_engineering_site_v208';
        const AUTH_STORAGE_KEY = 'yuyen_admin_auth_v208';
        const ADMIN_DEVICE_KEY = 'yuyen_admin_device_v209';
        const ADMIN_SECRET_STORAGE_KEY = 'yuyen_admin_secret_v209';
        const DEFAULT_ADMIN_SECRET_KEY = '';
        // URL หลักของ Google Apps Script (/exec) ที่ใช้ดึงข้อมูลสินค้าล่าสุดให้ทุกเครื่อง/ลูกค้าทุกคนอัตโนมัติ (V.5.01)
        // สำคัญ: ต้องตรงกับ Web App URL (/exec) ที่คุณกด Deploy ล่าสุดใน Google Apps Script
        const PUBLIC_CLOUD_GAS_URL = 'https://script.google.com/macros/s/AKfycbxQDPyUj82gGhqlfHl5YGbZAVokEmmDMu2HpudLsjEpiPrltsg_utSR6we3W2epK2ed/exec';
        const PUBLIC_CLOUD_SYNC_META_KEY = 'yuyen_public_cloud_sync_v501';
        const DEFAULT_HERO_DATA = 'assets/images/hero-default.jpg';
        const DEFAULT_LOGO_DATA = 'assets/images/logo.png';

                const PROD_IMG_VRV_SYSTEM = "https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=900&q=80";

        const defaultState = {
    "companyName": "อยู่เย็นเป็นสุข วิศวกรรม จำกัด",
    "companyFullName": "บริษัท อยู่เย็นเป็นสุข วิศวกรรม จำกัด (สำนักงานใหญ่)",
    "address": "594/151 ถ.หทัยราษฎร์ แขวงบางชัน เขตคลองสามวา กทม. 10510",
    "fullAddress": "594/151 ถนนหทัยราษฎร์ แขวงบางชัน เขตคลองสามวา กรุงเทพมหานคร 10510",
    "taxId": "0105569026761",
    "phone": "097-428-9224",
    "phoneAlt": "(+669 7428 9224)",
    "contactPerson": "คุณภรภัทร เครือบุญมา",
    "email": "yuyenpensuk.th@gmail.com / paraphat@gmail.com",
    "sloganTh": "\"เชื่อมโยงวิสัยทัศน์ สรรค์สร้างความสำเร็จ\"",
    "sloganEn": "Bridging vision and achievement",
    "heroBadge": "บริษัทรับเหมาก่อสร้างและงานระบบครบวงจร",
    "heroTitle1": "ติดตั้ง ล้าง ซ่อม และ",
    "heroTitle2": "จำหน่ายเครื่องปรับอากาศ",
    "heroDesc": "ดูแลเครื่องปรับอากาศครบวงจร ตั้งแต่เลือกซื้อแอร์ทุกยี่ห้อ อะไหล่แท้ ติดตั้ง ดูแลรักษา จนถึงงานระบบไฟฟ้าและเครื่องกล โดยทีมวิศวกรและช่างผู้ชำนาญ",
    "heroSlogan1": "งานดี มีคุณภาพ",
    "heroSlogan2": "บริการด้วยใจ",
    "features": [
        {
            "title": "เย็นสบาย",
            "sub": "ทุกฤดูกาล"
        },
        {
            "title": "มาตรฐาน",
            "sub": "งานติดตั้ง"
        },
        {
            "title": "ประหยัดพลังงาน",
            "sub": "เป็นมิตรต่อสิ่งแวดล้อม"
        },
        {
            "title": "งานไฟฟ้า",
            "sub": "และงานระบบครบวงจร"
        }
    ],
    "trustStats": [
        {
            "val": "20+",
            "title": "ปีแห่งประสบการณ์การทำงาน",
            "sub": "ในงานระบบปรับอากาศและวิศวกรรม"
        },
        {
            "val": "24 ชม.",
            "title": "บริการรวดเร็ว",
            "sub": "พร้อมติดต่อดูแลคุณตลอดเวลาภายใน 24 ชม"
        },
        {
            "val": "1 ปี",
            "title": "รับประกันงานติดตั้ง",
            "sub": "ดูแลหลังการขายโดยทีมช่างบริษัท"
        }
    ],
    "migratedWarrantyV10": true,
    "brands": [
        "Daikin",
        "Mitsubishi Heavy Duty",
        "Mitsubishi Electric",
        "Carrier",
        "Haier",
        "Midea",
        "Gree"
    ],
    "categories": [
        {
            "id": "wall",
            "label": "แอร์ติดผนัง"
        },
        {
            "id": "cat_1797424889253",
            "label": "แอร์สี่ทิศทาง"
        },
        {
            "id": "cat_1797424910167",
            "label": "แอร์แขวนใต้ฝ้า"
        },
        {
            "id": "duct",
            "label": "แอร์ต่อท่อลม (Duct Type)"
        },
        {
            "id": "floor",
            "label": "แอร์ตั้งพื้น / แขวนใต้ฝ้า"
        },
        {
            "id": "vrv",
            "label": "แอร์ระบบ VRV / VRF"
        },
        {
            "id": "cat_1797430717869",
            "label": "เครื่องฟอกอากาศ"
        }
    ],
    "heroSlideInterval": 4000,
    "heroSlides": [
        {
            "id": 901,
            "img": DEFAULT_HERO_DATA,
            "label": "ภาพหลักบริษัท (ตึก + หมวกนิรภัย + แอร์)"
        },
        {
            "id": 902,
            "img": "https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=1400&q=85",
            "label": "งานระบบปรับอากาศและวิศวกรรมอาคาร"
        },
        {
            "id": 903,
            "img": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1400&q=85",
            "label": "มาตรฐานงานติดตั้งและทีมวิศวกร"
        },
        {
            "id": 904,
            "img": "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1400&q=85",
            "label": "โครงการอาคารสำนักงานและเชิงพาณิชย์"
        }
    ],
    "trustQuote": "“ คุณภาพคือมาตรฐานของเรา ”",
    "ratesCleaning": [
        {
            "id": 401,
            "title": "ล้างแอร์ติดผนัง (9,000 - 24,000 BTU)",
            "desc": "ล้างคอยล์เย็น-คอยล์ร้อน เป่าท่อน้ำทิ้ง ตรวจเช็กน้ำยา",
            "price": 650,
            "unit": "เครื่อง"
        },
        {
            "id": 402,
            "title": "ล้างแอร์แขวน / สี่ทิศทาง (18,000 - 36,000 BTU)",
            "desc": "ถอดหน้ากาก ล้างถาดน้ำทิ้ง ปั๊มน้ำทิ้ง ตรวจกระแสไฟ",
            "price": 1200,
            "unit": "เครื่อง"
        },
        {
            "id": 403,
            "title": "ล้างใหญ่ตัดล้าง / ล้างคอยล์ AHU & FCU",
            "desc": "สำหรับอาคารสำนักงาน โรงงาน โรงพยาบาล (มีรายงานผลตรวจ)",
            "price": 1800,
            "unit": "เครื่อง"
        }
    ],
    "ratesInstall": [
        {
            "id": 501,
            "title": "ติดตั้งแอร์ใหม่เฉพาะค่าแรง+อุปกรณ์มาตรฐาน (9,000-18,000 BTU)",
            "desc": "ท่อทองแดงหนา 4 เมตร รางครอบท่อ สายไฟ เบรกเกอร์ ขาแขวน",
            "price": 2800,
            "unit": "เครื่อง"
        },
        {
            "id": 502,
            "title": "บริการรื้อถอนและย้ายจุดติดตั้งแอร์",
            "desc": "บล็อกน้ำยาเข้าคอมเพรสเซอร์ ถอดย้าย และติดตั้งใหม่พร้อมแวคคั่ม",
            "price": 3200,
            "unit": "เครื่อง"
        },
        {
            "id": 503,
            "title": "ตรวจเช็กซ่อมหน้างาน & เติมน้ำยา R32 / R410A",
            "desc": "เช็กรอยรั่วด้วยเกจดิจิทัล เติมน้ำยาเต็มระบบตามสเปกโรงงาน",
            "price": 900,
            "unit": "เครื่อง"
        }
    ],
    "ratesAccessories": [],
    "promo": {
        "enabled": true,
        "displayMode": "card",
        "badge": "HOT PROMOTION ประจำเดือนนี้",
        "title": "โปรโมชั่นแอร์ติดผนัง Inverter ลดราคาพิเศษ!",
        "subtitle": "เครื่องพร้อมติดตั้งมาตรฐานวิศวกรรม เฉพาะโปรโมชั่นประจำเดือนนี้เท่านั้น (จำนวนจำกัด)",
        "normalPrice": 21900,
        "promoPrice": 16900,
        "priceUnitText": "บาท / ชุด (เครื่องพร้อมติดตั้ง)",
        "highlights": [
            "แอร์ติดผนังระบบ Inverter ขนาด 12,000 BTU ประหยัดไฟเบอร์ 5",
            "ฟรี! ท่อทองแดงหนา 4 เมตร สายไฟ และเบรกเกอร์มาตรฐาน มอก.",
            "รับประกันงานติดตั้ง 1 ปีเต็ม ดูแลโดยทีมช่างบริษัทโดยตรง",
            "ออกใบกำกับภาษีเต็มรูปแบบได้ ทั้งบุคคลธรรมดาและนิติบุคคล"
        ],
        "validity": "ตั้งแต่วันนี้ - สิ้นเดือนนี้ (หรือจนกว่าสิทธิ์โปรโมชั่นจะครบจำนวน)",
        "ctaText": "รับสิทธิ์โปรโมชั่นนี้ (+ ขอใบเสนอราคา)",
        "img": "https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=1000&q=85"
    },
    "news": [
        {
            "id": 601,
            "cat": "คู่มือเลือกซื้อแอร์",
            "title": "ค่า SEER สำคัญอย่างไร? วิธีเลือกแอร์ Inverter ให้ประหยัดไฟสูงสุด",
            "desc": "เจาะลึกการดูฉลากประหยัดไฟเบอร์ 5 ติดดาว และวิธีคำนวณขนาด BTU ไม่ให้คอมเพรสเซอร์ทำงานหนักเกินไป",
            "img": "https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=800&q=80",
            "content": "การเลือกซื้อเครื่องปรับอากาศให้เย็นสบายและประหยัดค่าไฟในระยะยาว นอกจากการดูยี่ห้อและขนาด BTU แล้ว ค่าที่วิศวกรแนะนำให้ตรวจสอบเป็นอันดับต้น ๆ คือ ค่า SEER (Seasonal Energy Efficiency Ratio) ซึ่งแสดงถึงประสิทธิภาพการทำความเย็นเทียบกับพลังงานไฟฟ้าที่ใช้จริงตลอดทั้งฤดูกาล\n\n1. ยิ่งค่า SEER สูง ยิ่งประหยัดไฟ\nเครื่องปรับอากาศระบบ Inverter ที่มีค่า SEER ตั้งแต่ 20.00 ขึ้นไป (ฉลากประหยัดไฟเบอร์ 5 ระดับ 2–3 ดาว หรือ 5 ดาวรุ่นใหม่) จะช่วยลดค่าไฟได้มากกว่าแอร์ระบบ Fixed Speed ทั่วไปถึง 30–40% โดยเฉพาะห้องที่เปิดใช้งานต่อเนื่องวันละ 8 ชั่วโมงขึ้นไป\n\n2. เลือกขนาด BTU ให้เหมาะกับภาระความร้อนจริง\nหากเลือก BTU เล็กเกินไป คอมเพรสเซอร์จะเดินรอบสูงสุดตลอดเวลา ทำให้กินไฟและเสื่อมสภาพเร็ว แต่หากใหญ่เกินไปมาก เครื่องจะตัดต่อบ่อยและความชื้นในห้องไม่สมดุล แนะนำให้คำนวณจากพื้นที่ห้องร่วมกับปัจจัยทิศแดด ความสูงฝ้า และจำนวนผู้ใช้งาน\n\n3. มาตรฐานการติดตั้งมีผลต่อการประหยัดไฟ\nการเลือกขนาดท่อทองแดงและฉนวนหุ้มท่อที่ได้มาตรฐาน การทำสุญญากาศ (Vacuum) ระบบท่อก่อนปล่อยน้ำยา และการวางตำแหน่งคอยล์ร้อนในจุดที่ระบายอากาศได้ดี ล้วนช่วยให้เครื่องทำความเย็นได้เต็มประสิทธิภาพตามสเปกโรงงาน\n\nหากต้องการคำปรึกษาเรื่องการเลือกขนาดแอร์หรือประเมินหน้างาน สามารถติดต่อทีมวิศวกร บริษัท อยู่เย็นเป็นสุข วิศวกรรม จำกัด ได้ฟรีครับ",
            "date": "16 ธ.ค. 2569"
        },
        {
            "id": 602,
            "cat": "คุณภาพอากาศในอาคาร",
            "title": "ระบบเติมอากาศบริสุทธิ์ ERV และท่อลม PID Duct ดีต่ออาคารอย่างไร",
            "desc": "ลดฝุ่น PM 2.5 และก๊าซคาร์บอนไดออกไซด์ภายในห้องปิด พร้อมรักษาความเย็นไม่ให้สูญเสียพลังงาน",
            "img": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
            "content": "อาคารสำนักงาน โรงพยาบาล และบ้านพักอาศัยยุคใหม่มักออกแบบให้ปิดสนิทเพื่อป้องกันความร้อนและเสียงรบกวน ส่งผลให้ก๊าซคาร์บอนไดออกไซด์ (CO2) สะสมภายในห้อง ทำให้ผู้อยู่อาศัยรู้สึกอ่อนเพลีย ง่วงนอน หรือปวดศีรษะได้ง่าย\n\nบทบาทของระบบเติมอากาศบริสุทธิ์ ERV (Energy Recovery Ventilator)\n• ดึงอากาศใหม่จากภายนอกผ่านแผ่นกรองละเอียด (HEPA / PM 2.5 Filter) เข้าสู่ห้องอย่างต่อเนื่อง\n• แลกเปลี่ยนความเย็นและความชื้นระหว่างลมเย็นที่ระบายออกกับลมใหม่ที่เติมเข้ามา ช่วยลดภาระการทำงานของเครื่องปรับอากาศ\n• รักษาแรงดันบวก (Positive Pressure) ป้องกันฝุ่นละอองและกลิ่นไม่พึงประสงค์จากภายนอกเล็ดลอดเข้าอาคาร\n\nข้อดีของท่อส่งลม PID Duct (Pre-Insulated Duct)\n• น้ำหนักเบา แข็งแรง ติดตั้งได้รวดเร็วและลดภาระโครงสร้างฝ้าเพดาน\n• เป็นฉนวนกันความร้อนในตัว ลดการเกิดหยดน้ำ (Condensation) และการสูญเสียความเย็นตลอดแนวท่อ\n• พื้นผิวเรียบ ลดการสะสมของฝุ่นละอองและเชื้อรา เหมาะสำหรับงานอาคารสำนักงาน คลินิก และห้องสะอาด\n\nทีมวิศวกรของเราพร้อมออกแบบคำนวณอัตราการแลกเปลี่ยนอากาศ (ACH / CFM) และติดตั้งระบบ ERV พร้อมท่อลมครบวงจรตามมาตรฐานวิศวกรรมครับ",
            "date": "12 ธ.ค. 2569"
        },
        {
            "id": 603,
            "cat": "การบำรุงรักษา PM",
            "title": "สัญญาณเตือนก่อนคอมเพรสเซอร์แอร์พัง และรอบการล้างแอร์ที่เหมาะสม",
            "desc": "เช็กอาการแอร์ไม่ฉ่ำ เสียงดังผิดปกติ และน้ำหยด พร้อมตารางการบำรุงรักษาสำหรับบ้านและสำนักงาน",
            "img": "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=800&q=80",
            "content": "คอมเพรสเซอร์ถือเป็นหัวใจหลักของเครื่องปรับอากาศและเป็นอะไหล่ที่มีราคาสูงที่สุด การสังเกตอาการผิดปกติตั้งแต่เนิ่น ๆ และทำแผนบำรุงรักษาเชิงป้องกัน (Preventive Maintenance: PM) จะช่วยยืดอายุการใช้งานได้ยาวนานกว่า 10 ปี\n\nสัญญาณเตือนที่ควรรีบเรียกช่างตรวจสอบทันที\n1. แอร์เปิดนานแต่ไม่เย็นฉ่ำ ลมออกเบา หรือมีแต่น้ำแข็งเกาะที่ท่อน้ำยาและแผงคอยล์เย็น\n2. มีเสียงดังผิดปกติจากชุดคอยล์ร้อนด้านนอก หรือเบรกเกอร์ทริปบ่อยเมื่อคอมเพรสเซอร์เริ่มทำงาน\n3. มีน้ำหยดจากตัวเครื่องด้านใน หรือมีกลิ่นอับชื้นรุนแรงเวลาเปิดเครื่อง\n4. ค่าไฟฟ้าพุ่งสูงขึ้นผิดปกติทั้งที่ระยะเวลาการใช้งานเท่าเดิม\n\nรอบการล้างแอร์และบำรุงรักษาที่แนะนำ\n• บ้านพักอาศัยทั่วไป: ควรล้างใหญ่ทุก 6 เดือน และถอดล้างแผ่นกรองฝุ่นเองทุก 2–4 สัปดาห์\n• สำนักงาน ร้านค้า หรือพื้นที่ที่มีฝุ่นมาก: ควรล้างทำความสะอาดทุก 3–4 เดือน\n• ระบบแอร์อาคารขนาดใหญ่ (AHU / FCU / VRV): ควรทำสัญญาบำรุงรักษารายปี (PM) เพื่อตรวจวัดกระแสไฟฟ้า แรงดันน้ำยา และทำความสะอาดระบบระบายน้ำทิ้งอย่างสม่ำเสมอ",
            "date": "05 ธ.ค. 2569"
        }
    ],
    "fbUrl": "https://www.facebook.com/profile.php?id=61597575093582",
    "lineUrl": "https://line.me/ti/p/~0974289224",
    "lineQr": "assets/images/line-qr.jpg",
    "heroBg": "",
    "customLogo": "",
    "products": [
        {
            "id": 1001,
            "name": "Daikin FTKQ12YV2S (Max Inverter Star KQ Series)",
            "brand": "Daikin",
            "cat": "wall",
            "btu": 12300,
            "unitPrice": 15400,
            "installPrice": 15400,
            "img": "https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=700&q=80",
            "badge": "Inverter เบอร์ 5 ★",
            "spec": "SEER 19.22 • น้ำยา R32 • มอก.",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1002,
            "name": "Daikin FTKQ18YV2S (Max Inverter Star KZ/KQ Series)",
            "brand": "Daikin",
            "cat": "wall",
            "btu": 18100,
            "unitPrice": 23500,
            "installPrice": 23500,
            "img": "https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=700&q=80",
            "badge": "รุ่นเดิม • ยอดนิยม",
            "spec": "Inverter เบอร์ 5 • น้ำยา R32",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1003,
            "name": "Daikin FTKF18YV2S (Max Inverter Star KF Series)",
            "brand": "Daikin",
            "cat": "wall",
            "btu": 18100,
            "unitPrice": 26700,
            "installPrice": 26700,
            "img": "https://images.unsplash.com/photo-1565538810643-b5bdb714032a?auto=format&fit=crop&w=700&q=80",
            "badge": "กรองฝุ่น PM2.5 • เบอร์ 5",
            "spec": "Super PCB Pro 450V • CAZ Coil",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1004,
            "name": "Mitsubishi Heavy Duty DXK13YYM-W1 (Haru Inverter)",
            "brand": "Mitsubishi Heavy Duty",
            "cat": "wall",
            "btu": 12292,
            "unitPrice": 16900,
            "installPrice": 16900,
            "img": "https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=700&q=80",
            "badge": "Jet Flow ส่งลมไกล",
            "spec": "เบอร์ 5 • ประกันตัวเครื่อง+คอมฯ 5 ปี",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1005,
            "name": "Mitsubishi Heavy Duty DXK18YYM-W1 (Haru Inverter)",
            "brand": "Mitsubishi Heavy Duty",
            "cat": "wall",
            "btu": 18174,
            "unitPrice": 24900,
            "installPrice": 24900,
            "img": "https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=700&q=80",
            "badge": "ประหยัดไฟเบอร์ 5 ★★",
            "spec": "SEER 20.80 • Jet Flow • R32",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1006,
            "name": "Mitsubishi Heavy Duty DXK24YYM-W1 (Haru Inverter)",
            "brand": "Mitsubishi Heavy Duty",
            "cat": "wall",
            "btu": 24225,
            "unitPrice": 32500,
            "installPrice": 32500,
            "img": "https://images.unsplash.com/photo-1565538810643-b5bdb714032a?auto=format&fit=crop&w=700&q=80",
            "badge": "คอยล์ทองแดงแท้ทนทาน",
            "spec": "Inverter • น้ำยา R32",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1007,
            "name": "Mitsubishi Electric MSY-KY13VF (Happy Inverter)",
            "brand": "Mitsubishi Electric",
            "cat": "wall",
            "btu": 12283,
            "unitPrice": 17900,
            "installPrice": 17900,
            "img": "https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=700&q=80",
            "badge": "รุ่นเดิม • PM2.5",
            "spec": "SEER 18.15 • Dual Barrier • MAX PCB",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1008,
            "name": "Mitsubishi Electric MSY-KA13VF (Happy Inverter รุ่นใหม่)",
            "brand": "Mitsubishi Electric",
            "cat": "wall",
            "btu": 12283,
            "unitPrice": 16400,
            "installPrice": 16400,
            "img": "https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=700&q=80",
            "badge": "รุ่นใหม่ • เบอร์ 5",
            "spec": "Inverter • น้ำยา R32 • เงียบสนิท",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1009,
            "name": "Mitsubishi Electric MSY-KA18VF (Happy Inverter)",
            "brand": "Mitsubishi Electric",
            "cat": "wall",
            "btu": 17742,
            "unitPrice": 24800,
            "installPrice": 24800,
            "img": "https://images.unsplash.com/photo-1565538810643-b5bdb714032a?auto=format&fit=crop&w=700&q=80",
            "badge": "เงียบสนิท • ทนทานสูง",
            "spec": "Inverter • น้ำยา R32 • ประกันคอมฯ 5 ปี",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1010,
            "name": "Carrier XInverter Plus 42TVAB013-W-I (Wi-Fi)",
            "brand": "Carrier",
            "cat": "wall",
            "btu": 12200,
            "unitPrice": 19700,
            "installPrice": 19700,
            "img": "https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=700&q=80",
            "badge": "เบอร์ 5 • Wi-Fi Built-in",
            "spec": "X-Ionizer ฟอก PM2.5 • ประกันคอมฯ 10 ปี",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1011,
            "name": "Carrier XInverter Plus 42TVAB018-W-I (Wi-Fi)",
            "brand": "Carrier",
            "cat": "wall",
            "btu": 18000,
            "unitPrice": 25300,
            "installPrice": 25300,
            "img": "https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=700&q=80",
            "badge": "X-Ionizer ฟอก PM2.5",
            "spec": "ส่งลมไกล 15 ม. • ประกันอะไหล่ 5 ปี",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1012,
            "name": "Carrier XInverter Plus 42TVAB033B-O-I (Wi-Fi)",
            "brand": "Carrier",
            "cat": "wall",
            "btu": 30000,
            "unitPrice": 33110,
            "installPrice": 33110,
            "img": "https://images.unsplash.com/photo-1565538810643-b5bdb714032a?auto=format&fit=crop&w=700&q=80",
            "badge": "ห้องใหญ่ 30,000 BTU",
            "spec": "Wi-Fi • Anti-Shock • ประกันคอมฯ 10 ปี",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1013,
            "name": "Haier HSU-12VQEC05 (Clean Cool Inverter R32)",
            "brand": "Haier",
            "cat": "wall",
            "btu": 12000,
            "unitPrice": 13500,
            "installPrice": 13500,
            "img": "https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=700&q=80",
            "badge": "คอยล์ทองแดง • เบอร์ 5",
            "spec": "Blue Fin • Fast Cooling • น้ำยา R32",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1014,
            "name": "Haier HSU-24VNR03T (Clean Cool Inverter R32)",
            "brand": "Haier",
            "cat": "wall",
            "btu": 24000,
            "unitPrice": 22900,
            "installPrice": 22900,
            "img": "https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=700&q=80",
            "badge": "รับประกันคอมฯ 10 ปี",
            "spec": "Inverter • น้ำยา R32 • ประหยัดไฟเบอร์ 5",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1015,
            "name": "Midea MSCE-13CRFN8 (MPro Easy Inverter)",
            "brand": "Midea",
            "cat": "wall",
            "btu": 12000,
            "unitPrice": 11950,
            "installPrice": 11950,
            "img": "https://images.unsplash.com/photo-1565538810643-b5bdb714032a?auto=format&fit=crop&w=700&q=80",
            "badge": "คุ้มค่า • เบอร์ 5",
            "spec": "Inverter • น้ำยา R32",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1016,
            "name": "Midea MSCE-18CRFN8 (MPro Easy Inverter)",
            "brand": "Midea",
            "cat": "wall",
            "btu": 18000,
            "unitPrice": 14500,
            "installPrice": 14500,
            "img": "https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=700&q=80",
            "badge": "คอยล์ทองแดง PrimeGuard",
            "spec": "Inverter • น้ำยา R32",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1017,
            "name": "Midea MSEPC-24CRFN8-QD3W (Icy Easy Inverter)",
            "brand": "Midea",
            "cat": "wall",
            "btu": 24000,
            "unitPrice": 19600,
            "installPrice": 19600,
            "img": "https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=700&q=80",
            "badge": "Bio HEPA กรอง 0.3µm",
            "spec": "Golden Fin • Self-Cleaning • R32",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1018,
            "name": "Gree GWC12AGB2-K6DNA1E (Pular Inverter R32)",
            "brand": "Gree",
            "cat": "wall",
            "btu": 12052,
            "unitPrice": 12700,
            "installPrice": 12700,
            "img": "https://images.unsplash.com/photo-1565538810643-b5bdb714032a?auto=format&fit=crop&w=700&q=80",
            "badge": "ประกันคอมฯ 10 ปี อะไหล่ 5 ปี",
            "spec": "SEER 16.62 • คอยล์ทองแดง",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 1019,
            "name": "Gree GWC18ATDXD-K6DNA1A (Inverter R32)",
            "brand": "Gree",
            "cat": "wall",
            "btu": 18000,
            "unitPrice": 18500,
            "installPrice": 18500,
            "img": "https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=700&q=80",
            "badge": "Blue Fin คอยล์ทองแดง",
            "spec": "G10 Inverter • น้ำยา R32",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 2001,
            "name": "Daikin FCTF36AV2S (แอร์ฝังฝ้าสี่ทิศทาง)",
            "brand": "Daikin",
            "cat": "cat_1797424889253",
            "btu": 36000,
            "unitPrice": 48500,
            "installPrice": 48500,
            "img": "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=700&q=80",
            "badge": "รุ่นเดิม • 4 ทิศทาง",
            "spec": "Cassette Type • สำหรับออฟฟิศ/ร้านค้า",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 2002,
            "name": "Daikin FCFC36EV2S (SkyAir Inverter)",
            "brand": "Daikin",
            "cat": "cat_1797424889253",
            "btu": 36000,
            "unitPrice": 51900,
            "installPrice": 51900,
            "img": "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=700&q=80",
            "badge": "กระจายลมรอบทิศ 360°",
            "spec": "SkyAir Inverter • น้ำยา R32",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 2003,
            "name": "Mitsubishi Heavy Duty FDT100YA-W1-WL (FDT Series)",
            "brand": "Mitsubishi Heavy Duty",
            "cat": "cat_1797424889253",
            "btu": 36251,
            "unitPrice": 82900,
            "installPrice": 82900,
            "img": "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=700&q=80",
            "badge": "Individual Flap 4 ด้าน",
            "spec": "Draft Prevention Panel • Blue Fin",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 2004,
            "name": "Mitsubishi Electric PLY-SM36EA4 (Cassette Inverter)",
            "brand": "Mitsubishi Electric",
            "cat": "cat_1797424889253",
            "btu": 36167,
            "unitPrice": 72500,
            "installPrice": 72500,
            "img": "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=700&q=80",
            "badge": "ประหยัดไฟเบอร์ 5",
            "spec": "Mr.Slim • 4 ทิศทาง Inverter",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 2005,
            "name": "Carrier X-Power 40TGV0361UP / 38TGV0361A1",
            "brand": "Carrier",
            "cat": "cat_1797424889253",
            "btu": 36100,
            "unitPrice": 54900,
            "installPrice": 54900,
            "img": "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=700&q=80",
            "badge": "Inverter เบอร์ 5 • 220V",
            "spec": "ประกันคอมฯ 7 ปี อะไหล่ 2 ปี • ท่อ 5/8\"+3/8\"",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 2006,
            "name": "Haier HCSI36PSR32F (4-Way Inverter)",
            "brand": "Haier",
            "cat": "cat_1797424889253",
            "btu": 36000,
            "unitPrice": 40900,
            "installPrice": 40900,
            "img": "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=700&q=80",
            "badge": "360° Airflow • PID Inverter",
            "spec": "Self-Cleaning • หน้ากาก ABS ไม่เหลือง",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 2007,
            "name": "Midea MCD1-36CRDN8-R (4-Way Inverter 380V)",
            "brand": "Midea",
            "cat": "cat_1797424889253",
            "btu": 36000,
            "unitPrice": 39900,
            "installPrice": 39900,
            "img": "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=700&q=80",
            "badge": "Full DC Inverter เบอร์ 5 ★",
            "spec": "Hyper Grafins • Drain Pump ในตัว • 380V",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 3001,
            "name": "Carrier 42TSR036 (แขวนใต้ฝ้า Inverter R32)",
            "brand": "Carrier",
            "cat": "cat_1797424910167",
            "btu": 36000,
            "unitPrice": 42900,
            "installPrice": 42900,
            "img": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80",
            "badge": "สำหรับออฟฟิศ/โรงงาน",
            "spec": "Inverter • น้ำยา R32",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 3002,
            "name": "Carrier X-Power 42TGV0361CP / 38TGV0361A1",
            "brand": "Carrier",
            "cat": "cat_1797424910167",
            "btu": 36100,
            "unitPrice": 47500,
            "installPrice": 47500,
            "img": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80",
            "badge": "Inverter เบอร์ 5 • 220V",
            "spec": "ประกันคอมฯ 7 ปี อะไหล่ 2 ปี • ไฟ 220V",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 3003,
            "name": "Haier HCFI-36PSR32 (แขวนใต้ฝ้า Inverter)",
            "brand": "Haier",
            "cat": "cat_1797424910167",
            "btu": 36915,
            "unitPrice": 47900,
            "installPrice": 47900,
            "img": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80",
            "badge": "สวิง 4 ทิศ • คอยล์ทองแดง",
            "spec": "ไฟ 220V • เบอร์ 5 • ประกันคอมฯ 10 ปี",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 3004,
            "name": "Mitsubishi Electric PCY-SM36KAL4-TH / PUY-SM36YKA4-TH",
            "brand": "Mitsubishi Electric",
            "cat": "cat_1797424910167",
            "btu": 36167,
            "unitPrice": 60500,
            "installPrice": 60500,
            "img": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80",
            "badge": "Mr.Slim Inverter 380V",
            "spec": "เบอร์ 5 • รีโมทไร้สาย • ประกันคอมฯ 5 ปี",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 4001,
            "name": "Carrier 42TGF0241BP / 38TGF0241A1 (Fixed Speed)",
            "brand": "Carrier",
            "cat": "duct",
            "btu": 24200,
            "unitPrice": 21070,
            "installPrice": 21070,
            "img": "https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=900&q=80",
            "badge": "High Static • สูง 275 มม.",
            "spec": "ไฟ 220V • ปั๊มน้ำทิ้งในตัว • คอยล์กันสนิม",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 4002,
            "name": "Carrier 42TGV0241BP / 38TGV0241A1 (Inverter)",
            "brand": "Carrier",
            "cat": "duct",
            "btu": 24200,
            "unitPrice": 31950,
            "installPrice": 31950,
            "img": "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=800&q=80",
            "badge": "Twin Rotary Inverter เบอร์ 5",
            "spec": "สูง 275 มม. • ปั๊มน้ำทิ้ง 850 มม. • 220V",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 4003,
            "name": "Carrier 42TGV0361BP / 38TGV0361A1 (Inverter)",
            "brand": "Carrier",
            "cat": "duct",
            "btu": 36100,
            "unitPrice": 47300,
            "installPrice": 47300,
            "img": "https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=900&q=80",
            "badge": "งานอาคารสำนักงาน • เบอร์ 5",
            "spec": "ESP 0.12-0.48 in.wg • ดูดกลับ 2 ทาง",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 4004,
            "name": "Mitsubishi Electric PE-M36JAKL-TH / PU-M36VAK-TH",
            "brand": "Mitsubishi Electric",
            "cat": "duct",
            "btu": 35485,
            "unitPrice": 46100,
            "installPrice": 46100,
            "img": "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=800&q=80",
            "badge": "Mr.Slim ซ่อนฝ้าสูง 250 มม.",
            "spec": "Fixed Speed • ESP 70 Pa • PCB กันไฟกระชาก 450V",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 5001,
            "name": "Midea MUE-18CRDN8-Q (ตั้งพื้น/แขวนใต้ฝ้า Inverter)",
            "brand": "Midea",
            "cat": "floor",
            "btu": 18000,
            "unitPrice": 22900,
            "installPrice": 22900,
            "img": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80",
            "badge": "ติดตั้งได้ 2 แบบ • 3D Flow",
            "spec": "PrimeGuard คอยล์ทองแดง • ไฟ 150-260V",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 5002,
            "name": "Daikin FHNQ Series (แขวนใต้ฝ้า R410A รุ่นเริ่มต้น)",
            "brand": "Daikin",
            "cat": "floor",
            "btu": 13000,
            "unitPrice": 23818,
            "installPrice": 23818,
            "img": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80",
            "badge": "เบอร์ 5 • รีโมทไร้สาย",
            "spec": "ซีรีส์ 13,000-48,000 BTU • ประกันคอมฯ 5 ปี",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 6001,
            "name": "Daikin MC30ZV1S (เครื่องฟอกอากาศ Streamer HEPA)",
            "brand": "Daikin",
            "cat": "cat_1797430717869",
            "btu": 0,
            "unitPrice": 3999,
            "installPrice": 3999,
            "img": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
            "badge": "23 ตร.ม. • เงียบ 19 dB",
            "spec": "ห้องไม่เกิน 23 ตร.ม. • HEPA กรอง 99.97%",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 6002,
            "name": "Daikin MCM55AV1SW (เครื่องฟอกอากาศ Streamer + Plasma)",
            "brand": "Daikin",
            "cat": "cat_1797430717869",
            "btu": 0,
            "unitPrice": 8990,
            "installPrice": 8990,
            "img": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
            "badge": "41 ตร.ม. • เซนเซอร์ PM2.5",
            "spec": "ห้องไม่เกิน 41 ตร.ม. • Active Plasma Ion",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 6003,
            "name": "Daikin MC55ZV1S (เครื่องฟอกอากาศ TAFU-HEPA)",
            "brand": "Daikin",
            "cat": "cat_1797430717869",
            "btu": 0,
            "unitPrice": 11290,
            "installPrice": 11290,
            "img": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
            "badge": "41 ตร.ม. • Streamer",
            "spec": "ห้องไม่เกิน 41 ตร.ม. • TAFU-HEPA + Carbon",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 6004,
            "name": "Mitsubishi Electric MA-E85R-T (เครื่องฟอกอากาศ 60 ตร.ม.)",
            "brand": "Mitsubishi Electric",
            "cat": "cat_1797430717869",
            "btu": 0,
            "unitPrice": 19500,
            "installPrice": 19500,
            "img": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
            "badge": "60 ตร.ม. • CADR 508 CFM",
            "spec": "ห้องไม่เกิน 60 ตร.ม. • Smart Search 5 ทิศทาง",
            "group": "ac",
            "unit": "เครื่อง"
        },
        {
            "id": 7001,
            "name": "คอมเพรสเซอร์โรตารี่ R32 แท้ (12,000-24,000 BTU)",
            "brand": "อะไหล่แท้",
            "cat": "parts_comp",
            "btu": 0,
            "unitPrice": 4800,
            "installPrice": 4800,
            "img": "https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=700&q=80",
            "badge": "อะไหล่แท้ศูนย์",
            "spec": "อะไหล่แท้สำหรับเครื่องปรับอากาศ R32",
            "group": "parts",
            "unit": "ชุด"
        },
        {
            "id": 7002,
            "name": "แผงบอร์ดคอยล์เย็น / คอยล์ร้อน Inverter แท้ทุกยี่ห้อ",
            "brand": "อะไหล่แท้",
            "cat": "parts_pcb",
            "btu": 0,
            "unitPrice": 2900,
            "installPrice": 2900,
            "img": "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=700&q=80",
            "badge": "พร้อมเปลี่ยนหน้างาน",
            "spec": "อะไหล่แผงวงจร PCB Inverter แท้",
            "group": "parts",
            "unit": "ชุด"
        },
        {
            "id": 7003,
            "name": "ท่อทองแดงหนา + ฉนวน + น้ำยา R32 ยกถัง",
            "brand": "อะไหล่แท้",
            "cat": "parts_pipe",
            "btu": 0,
            "unitPrice": 2450,
            "installPrice": 2450,
            "img": "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&w=700&q=80",
            "badge": "เกรดงานโครงการ",
            "spec": "ชุดอุปกรณ์ติดตั้งมาตรฐานงานโครงการ",
            "group": "parts",
            "unit": "ชุด"
        },
        {
            "id": 1091,
            "group": "ac",
            "unit": "เครื่อง",
            "name": "Daikin FHNQ24MV2S / RNQ24MV2S (แขวนใต้ฝ้า)",
            "brand": "Daikin",
            "cat": "cat_1797424910167",
            "btu": 24000,
            "unitPrice": 45000,
            "installPrice": 45000,
            "img": "https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=700&q=80",
            "badge": "มอก. • R-410A",
            "spec": "24,000 BTU • ไฟ 220V • น้ำยา R-410A • แขวนใต้ฝ้า",
            "details": "• มาตรฐานงานติดตั้งฟรีระยะ 4 เมตร (ท่อน้ำยาทองแดงหนา 0.711 มม. พร้อมฉนวน + รางครอบท่อ Premium สีครีม 4 ม. + สายไฟ มอก. + ท่อน้ำทิ้ง PVC สีฟ้า + ขายาง/ขาแขวนสำหรับ 9,000–24,000 BTU)\n• กรณีเกินระยะมาตรฐาน 4 เมตร: ท่อน้ำยาส่วนเกิน 800–1,350 บาท/ม. (ตามขนาด BTU), รางครอบท่อส่วนเกิน 300 บาท/ม., สายไฟ 380V ส่วนเกิน 240 บาท/ม., ขาแขวนคอยล์ร้อนขนาด 30,000–60,000 BTU ชุดละ 800 บาท\n• ราคาหน้าเว็บเป็นราคาเฉพาะเครื่อง (งานติดตั้งและอุปกรณ์ส่วนเกินประเมินตามหน้างานจริง)"
        },
        {
            "id": 1092,
            "group": "ac",
            "unit": "เครื่อง",
            "name": "Daikin FHNQ30MAV2S / RNQ30MAV2S (แขวนใต้ฝ้า)",
            "brand": "Daikin",
            "cat": "cat_1797424910167",
            "btu": 30000,
            "unitPrice": 53800,
            "installPrice": 53800,
            "img": "https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=700&q=80",
            "badge": "มอก. • R-410A",
            "spec": "30,000 BTU • ไฟ 220V • น้ำยา R-410A • แขวนใต้ฝ้า",
            "details": "• มาตรฐานงานติดตั้งฟรีระยะ 4 เมตร (ท่อน้ำยาทองแดงหนา 0.711 มม. พร้อมฉนวน + รางครอบท่อ Premium สีครีม 4 ม. + สายไฟ มอก. + ท่อน้ำทิ้ง PVC สีฟ้า + ขายาง/ขาแขวนสำหรับ 9,000–24,000 BTU)\n• กรณีเกินระยะมาตรฐาน 4 เมตร: ท่อน้ำยาส่วนเกิน 800–1,350 บาท/ม. (ตามขนาด BTU), รางครอบท่อส่วนเกิน 300 บาท/ม., สายไฟ 380V ส่วนเกิน 240 บาท/ม., ขาแขวนคอยล์ร้อนขนาด 30,000–60,000 BTU ชุดละ 800 บาท\n• ราคาหน้าเว็บเป็นราคาเฉพาะเครื่อง (งานติดตั้งและอุปกรณ์ส่วนเกินประเมินตามหน้างานจริง)"
        },
        {
            "id": 1093,
            "group": "ac",
            "unit": "เครื่อง",
            "name": "Daikin FHNQ36MAV2S / RNQ36MAV2S (แขวนใต้ฝ้า)",
            "brand": "Daikin",
            "cat": "cat_1797424910167",
            "btu": 36000,
            "unitPrice": 58300,
            "installPrice": 58300,
            "img": "https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=700&q=80",
            "badge": "มอก. • R-410A",
            "spec": "36,000 BTU • ไฟ 220V • น้ำยา R-410A • แขวนใต้ฝ้า",
            "details": "• มาตรฐานงานติดตั้งฟรีระยะ 4 เมตร (ท่อน้ำยาทองแดงหนา 0.711 มม. พร้อมฉนวน + รางครอบท่อ Premium สีครีม 4 ม. + สายไฟ มอก. + ท่อน้ำทิ้ง PVC สีฟ้า + ขายาง/ขาแขวนสำหรับ 9,000–24,000 BTU)\n• กรณีเกินระยะมาตรฐาน 4 เมตร: ท่อน้ำยาส่วนเกิน 800–1,350 บาท/ม. (ตามขนาด BTU), รางครอบท่อส่วนเกิน 300 บาท/ม., สายไฟ 380V ส่วนเกิน 240 บาท/ม., ขาแขวนคอยล์ร้อนขนาด 30,000–60,000 BTU ชุดละ 800 บาท\n• ราคาหน้าเว็บเป็นราคาเฉพาะเครื่อง (งานติดตั้งและอุปกรณ์ส่วนเกินประเมินตามหน้างานจริง)"
        },
        {
            "id": 1094,
            "group": "ac",
            "unit": "เครื่อง",
            "name": "Daikin FCFC13DV2S / RZFC13DV2S (สี่ทิศทาง Inverter)",
            "brand": "Daikin",
            "cat": "cat_1797424889253",
            "btu": 13600,
            "unitPrice": 37900,
            "installPrice": 37900,
            "img": "https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=700&q=80",
            "badge": "Inverter • R-32",
            "spec": "13,600 (6,100-15,400) BTU • ไฟ 220V • น้ำยา R-32 • สี่ทิศทาง",
            "details": "• มาตรฐานงานติดตั้งฟรีระยะ 4 เมตร (ท่อน้ำยาทองแดงหนา 0.711 มม. พร้อมฉนวน + รางครอบท่อ Premium สีครีม 4 ม. + สายไฟ มอก. + ท่อน้ำทิ้ง PVC สีฟ้า + ขายาง/ขาแขวนสำหรับ 9,000–24,000 BTU)\n• กรณีเกินระยะมาตรฐาน 4 เมตร: ท่อน้ำยาส่วนเกิน 800–1,350 บาท/ม. (ตามขนาด BTU), รางครอบท่อส่วนเกิน 300 บาท/ม., สายไฟ 380V ส่วนเกิน 240 บาท/ม., ขาแขวนคอยล์ร้อนขนาด 30,000–60,000 BTU ชุดละ 800 บาท\n• ราคาหน้าเว็บเป็นราคาเฉพาะเครื่อง (งานติดตั้งและอุปกรณ์ส่วนเกินประเมินตามหน้างานจริง)"
        },
        {
            "id": 1095,
            "group": "ac",
            "unit": "เครื่อง",
            "name": "Daikin FCFC42DV2S / RZFC42DY2S (สี่ทิศทาง Inverter)",
            "brand": "Daikin",
            "cat": "cat_1797424889253",
            "btu": 42000,
            "unitPrice": 81200,
            "installPrice": 81200,
            "img": "https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=700&q=80",
            "badge": "Inverter • R-32 • 380V",
            "spec": "42,000 (19,500-47,800) BTU • ไฟ 380V • น้ำยา R-32 • สี่ทิศทาง",
            "details": "• มาตรฐานงานติดตั้งฟรีระยะ 4 เมตร (ท่อน้ำยาทองแดงหนา 0.711 มม. พร้อมฉนวน + รางครอบท่อ Premium สีครีม 4 ม. + สายไฟ มอก. + ท่อน้ำทิ้ง PVC สีฟ้า + ขายาง/ขาแขวนสำหรับ 9,000–24,000 BTU)\n• กรณีเกินระยะมาตรฐาน 4 เมตร: ท่อน้ำยาส่วนเกิน 800–1,350 บาท/ม. (ตามขนาด BTU), รางครอบท่อส่วนเกิน 300 บาท/ม., สายไฟ 380V ส่วนเกิน 240 บาท/ม., ขาแขวนคอยล์ร้อนขนาด 30,000–60,000 BTU ชุดละ 800 บาท\n• ราคาหน้าเว็บเป็นราคาเฉพาะเครื่อง (งานติดตั้งและอุปกรณ์ส่วนเกินประเมินตามหน้างานจริง)"
        }
    ],
    "projects": [
        {
            "id": 101,
            "type": "project",
            "title": "ติดตั้งระบบปรับอากาศและท่อส่งลม PID Duct",
            "loc": "อาคารสำนักงานและคลินิกเฉพาะทาง กรุงเทพฯ",
            "img": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80",
            "desc": "ออกแบบและติดตั้งระบบปรับอากาศพร้อมท่อส่งลมฉนวนสำเร็จรูป PID Duct เน้นการกระจายลมเย็นสม่ำเสมอ ลดการเกิดหยดน้ำ และควบคุมระดับเสียงให้เหมาะสมกับพื้นที่ทำงานและคลินิก",
            "photos": [
                {
                    "img": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80",
                    "caption": ""
                }
            ]
        },
        {
            "id": 102,
            "type": "project",
            "title": "งานบำรุงรักษาระบบ AHU / FCU และระบบไฟฟ้า",
            "loc": "อาคารศูนย์การแพทย์และโรงพยาบาล",
            "img": "https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=900&q=80",
            "desc": "บริการล้างใหญ่คอยล์เย็น AHU / FCU ตรวจวัดกระแสไฟฟ้า แรงดันน้ำยา และตรวจสอบตู้ควบคุมตามรอบแผน Preventive Maintenance พร้อมจัดทำรายงานสรุปผลตรวจส่งมอบครบถ้วน",
            "photos": [
                {
                    "img": "https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=900&q=80",
                    "caption": ""
                }
            ]
        },
        {
            "id": 103,
            "type": "project",
            "title": "ติดตั้งระบบแอร์สี่ทิศทางและระบบเติมอากาศ ERV",
            "loc": "โครงการเชิงพาณิชย์และโชว์รูมรถยนต์",
            "img": "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=80",
            "desc": "ติดตั้งเครื่องปรับอากาศแบบสี่ทิศทาง (Cassette Type) ควบคู่ระบบเติมอากาศบริสุทธิ์ ERV กรองฝุ่น PM 2.5 ช่วยลดความร้อนสะสมและประหยัดพลังงานไฟฟ้าในอาคารพาณิชย์",
            "photos": [
                {
                    "img": "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=80",
                    "caption": ""
                }
            ]
        }
    ],
    "behind": [
        {
            "id": 201,
            "type": "behind",
            "title": "การเชื่อมท่อทองแดงด้วยไนโตรเจนป้องกันเขม่า",
            "loc": "มาตรฐานงานติดตั้งของทีมช่างอยู่เย็นเป็นสุข",
            "img": "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&w=900&q=80",
            "desc": "ทุกจุดเชื่อมท่อทองแดงผ่านการอัดแก๊สไนโตรเจน (Nitrogen Purging) ระหว่างเชื่อม เพื่อป้องกันเขม่าออกไซด์ภายในท่อ ช่วยยืดอายุการใช้งานของคอมเพรสเซอร์และวาล์วขยายตัว",
            "photos": [
                {
                    "img": "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&w=900&q=80",
                    "caption": ""
                }
            ]
        },
        {
            "id": 202,
            "type": "behind",
            "title": "ตรวจวัดค่าสุญญากาศ (Vacuum) และแรงดันน้ำยาดิจิทัล",
            "loc": "ตรวจสอบคุณภาพ 100% ก่อนส่งมอบงาน",
            "img": "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80",
            "desc": "ทำสุญญากาศระบบท่อด้วยปั๊มแวคคั่มและเกจวัดดิจิทัล ตรวจเช็กรอยรั่วและทดสอบรันเครื่องวัดอุณหภูมิลมส่ง (Supply / Return) ก่อนส่งมอบทุกเครื่อง",
            "photos": [
                {
                    "img": "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80",
                    "caption": ""
                }
            ]
        },
        {
            "id": 203,
            "type": "behind",
            "title": "ทีมวิศวกรเข้าสำรวจหน้างานและคำนวณ Cooling Load",
            "loc": "วางแผนติดตั้งแม่นยำตรงตามแบบวิศวกรรม",
            "img": "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80",
            "desc": "สำรวจพื้นที่จริง ตรวจสอบทิศแดด โครงสร้างฝ้าเพดาน แนวเดินท่อ และพิกัดไฟฟ้า เพื่อจัดทำแบบติดตั้งและประมาณราคา BOQ อย่างแม่นยำโปร่งใส",
            "photos": [
                {
                    "img": "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80",
                    "caption": ""
                }
            ]
        }
    ],
    "marqueeSpeed": "28s",
    "clients": [
        {
            "id": 1797417974656,
            "name": "บริษัท เจเอเอส แอสเซ็ท จำกัด (มหาชน)",
            "type": "ศูนย์การค้า & อสังหาริมทรัพย์",
            "img": "data:image/png;base64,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"
        },
        {
            "id": 1797423278242,
            "name": "บริษัท ซีเนร่า ซีเนียร์ เวลเนส จำกัด",
            "type": "โรงแรม & ศูนย์ฟื้นฟูสุขภาพ",
            "img": "data:image/png;base64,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"
        },
        {
            "id": 301,
            "name": "ศูนย์การแพทย์บูรพา",
            "type": "โรงพยาบาล & คลินิก",
            "img": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMjAgOTAiIHdpZHRoPSIyMjAiIGhlaWdodD0iOTAiPgogICAgICAgICAgICA8cmVjdCB4PSIxNCIgeT0iMTgiIHdpZHRoPSI1NCIgaGVpZ2h0PSI1NCIgcng9IjE0IiBmaWxsPSIjMEQ1QzMxIi8+CiAgICAgICAgICAgIDxwYXRoIGQ9Ik00MSAyOXYzMk0yNSA0NWgzMiIgc3Ryb2tlPSIjOThEODRFIiBzdHJva2Utd2lkdGg9IjciIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPgogICAgICAgICAgICA8dGV4dCB4PSI4MCIgeT0iNDMiIGZvbnQtZmFtaWx5PSJQcm9tcHQsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTYiIGZvbnQtd2VpZ2h0PSI4MDAiIGZpbGw9IiMwNjNCMUYiPkJVUkFQSEE8L3RleHQ+CiAgICAgICAgICAgIDx0ZXh0IHg9IjgwIiB5PSI2MSIgZm9udC1mYW1pbHk9IlByb21wdCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMSIgZm9udC13ZWlnaHQ9IjYwMCIgZmlsbD0iIzE2N0Q0MiI+TUVESUNBTCBDRU5URVI8L3RleHQ+CiAgICAgICAgPC9zdmc+"
        },
        {
            "id": 302,
            "name": "เดอะ ไลท์เฮาส์ พร็อพเพอร์ตี้",
            "type": "อาคารสำนักงาน",
            "img": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMjAgOTAiIHdpZHRoPSIyMjAiIGhlaWdodD0iOTAiPgogICAgICAgICAgICA8cG9seWdvbiBwb2ludHM9IjQxLDE0IDU4LDcyIDI0LDcyIiBmaWxsPSIjMDYzQjFGIi8+CiAgICAgICAgICAgIDxwb2x5Z29uIHBvaW50cz0iNDEsMjQgNTAsNTIgMzIsNTIiIGZpbGw9IiM3QkMxNDIiLz4KICAgICAgICAgICAgPGNpcmNsZSBjeD0iNDEiIGN5PSIyMCIgcj0iNSIgZmlsbD0iIzk4RDg0RSIvPgogICAgICAgICAgICA8dGV4dCB4PSI3MiIgeT0iNDMiIGZvbnQtZmFtaWx5PSJQcm9tcHQsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTUiIGZvbnQtd2VpZ2h0PSI4MDAiIGZpbGw9IiMwNjNCMUYiPkxJR0hUSE9VU0U8L3RleHQ+CiAgICAgICAgICAgIDx0ZXh0IHg9IjcyIiB5PSI2MCIgZm9udC1mYW1pbHk9IlByb21wdCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMC41IiBmb250LXdlaWdodD0iNjAwIiBmaWxsPSIjNDc1NTY5Ij5QUk9QRVJUWSBHUk9VUDwvdGV4dD4KICAgICAgICA8L3N2Zz4="
        },
        {
            "id": 303,
            "name": "สยาม ออโต้ โมทีฟ",
            "type": "โชว์รูมรถยนต์",
            "img": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMjAgOTAiIHdpZHRoPSIyMjAiIGhlaWdodD0iOTAiPgogICAgICAgICAgICA8Y2lyY2xlIGN4PSI0MiIgY3k9IjQ1IiByPSIyNSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMEY0QzgxIiBzdHJva2Utd2lkdGg9IjYiLz4KICAgICAgICAgICAgPHBhdGggZD0iTTIzIDQ1aDM4TTQyIDIwdjUwIiBzdHJva2U9IiMxOEI3QjIiIHN0cm9rZS13aWR0aD0iNCIvPgogICAgICAgICAgICA8Y2lyY2xlIGN4PSI0MiIgY3k9IjQ1IiByPSI3IiBmaWxsPSIjMEY0QzgxIi8+CiAgICAgICAgICAgIDx0ZXh0IHg9Ijc4IiB5PSI0MyIgZm9udC1mYW1pbHk9IlByb21wdCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNiIgZm9udC13ZWlnaHQ9IjgwMCIgZmlsbD0iIzBGNEM4MSI+U0lBTSBBVVRPPC90ZXh0PgogICAgICAgICAgICA8dGV4dCB4PSI3OCIgeT0iNjAiIGZvbnQtZmFtaWx5PSJQcm9tcHQsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTAuNSIgZm9udC13ZWlnaHQ9IjYwMCIgZmlsbD0iIzBFNzQ5MCI+U0hPV1JPT00gJmFtcDsgU0VSVklDRTwvdGV4dD4KICAgICAgICA8L3N2Zz4="
        },
        {
            "id": 304,
            "name": "เอเพ็กซ์ อินดัสเทรียล เทค",
            "type": "โรงงานอุตสาหกรรม",
            "img": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMjAgOTAiIHdpZHRoPSIyMjAiIGhlaWdodD0iOTAiPgogICAgICAgICAgICA8cmVjdCB4PSIxNiIgeT0iMjAiIHdpZHRoPSI1MCIgaGVpZ2h0PSI1MCIgcng9IjEwIiBmaWxsPSIjMUUyOTNCIi8+CiAgICAgICAgICAgIDxwYXRoIGQ9Ik0yNiA1NmwxNS0yNiAxNSAyNmgtOWwtNi0xMS02IDExeiIgZmlsbD0iIzdCQzE0MiIvPgogICAgICAgICAgICA8dGV4dCB4PSI3NiIgeT0iNDMiIGZvbnQtZmFtaWx5PSJQcm9tcHQsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTYiIGZvbnQtd2VpZ2h0PSI4MDAiIGZpbGw9IiMxRTI5M0IiPkFQRVggVEVDSDwvdGV4dD4KICAgICAgICAgICAgPHRleHQgeD0iNzYiIHk9IjYwIiBmb250LWZhbWlseT0iUHJvbXB0LCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjEwLjUiIGZvbnQtd2VpZ2h0PSI2MDAiIGZpbGw9IiM2NDc0OEIiPklORFVTVFJJQUwgQ09SUC48L3RleHQ+CiAgICAgICAgPC9zdmc+"
        },
        {
            "id": 305,
            "name": "กรีนพาร์ค ออฟฟิศ ทาวเวอร์",
            "type": "อาคารพาณิชย์",
            "img": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMjAgOTAiIHdpZHRoPSIyMjAiIGhlaWdodD0iOTAiPgogICAgICAgICAgICA8cmVjdCB4PSIxOCIgeT0iMjYiIHdpZHRoPSIxNiIgaGVpZ2h0PSI0NCIgcng9IjMiIGZpbGw9IiMwRDVDMzEiLz4KICAgICAgICAgICAgPHJlY3QgeD0iMzgiIHk9IjE2IiB3aWR0aD0iMTgiIGhlaWdodD0iNTQiIHJ4PSIzIiBmaWxsPSIjMTY3RDQyIi8+CiAgICAgICAgICAgIDxyZWN0IHg9IjU5IiB5PSIzNCIgd2lkdGg9IjEyIiBoZWlnaHQ9IjM2IiByeD0iMyIgZmlsbD0iIzdCQzE0MiIvPgogICAgICAgICAgICA8dGV4dCB4PSI4MCIgeT0iNDMiIGZvbnQtZmFtaWx5PSJQcm9tcHQsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTUiIGZvbnQtd2VpZ2h0PSI4MDAiIGZpbGw9IiMwNjNCMUYiPkdSRUVOUEFSSzwvdGV4dD4KICAgICAgICAgICAgPHRleHQgeD0iODAiIHk9IjYwIiBmb250LWZhbWlseT0iUHJvbXB0LCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjEwLjUiIGZvbnQtd2VpZ2h0PSI2MDAiIGZpbGw9IiMxNjdENDIiPk9GRklDRSBUT1dFUjwvdGV4dD4KICAgICAgICA8L3N2Zz4="
        },
        {
            "id": 306,
            "name": "เมโทร รีเทล พลาซ่า",
            "type": "ศูนย์การค้า & รีเทล",
            "img": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMjAgOTAiIHdpZHRoPSIyMjAiIGhlaWdodD0iOTAiPgogICAgICAgICAgICA8cmVjdCB4PSIxNiIgeT0iMjAiIHdpZHRoPSI1MCIgaGVpZ2h0PSI1MCIgcng9IjI1IiBmaWxsPSIjMEQ5NDg4Ii8+CiAgICAgICAgICAgIDxwYXRoIGQ9Ik0yOCA1NFYzNGwxMyAxMiAxMy0xMnYyMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkZGRkZGIiBzdHJva2Utd2lkdGg9IjUiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPgogICAgICAgICAgICA8dGV4dCB4PSI3NiIgeT0iNDMiIGZvbnQtZmFtaWx5PSJQcm9tcHQsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTUuNSIgZm9udC13ZWlnaHQ9IjgwMCIgZmlsbD0iIzExNUU1OSI+TUVUUk8gUExBWkE8L3RleHQ+CiAgICAgICAgICAgIDx0ZXh0IHg9Ijc2IiB5PSI2MCIgZm9udC1mYW1pbHk9IlByb21wdCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMC41IiBmb250LXdlaWdodD0iNjAwIiBmaWxsPSIjMEQ5NDg4Ij5SRVRBSUwgJmFtcDsgTElGRVNUWUxFPC90ZXh0PgogICAgICAgIDwvc3ZnPg=="
        },
        {
            "id": 307,
            "name": "บางชัน โคลด์ โลจิสติกส์",
            "type": "คลังสินค้าควบคุมอุณหภูมิ",
            "img": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMjAgOTAiIHdpZHRoPSIyMjAiIGhlaWdodD0iOTAiPgogICAgICAgICAgICA8cG9seWdvbiBwb2ludHM9IjQxLDE1IDY1LDI5IDY1LDU5IDQxLDczIDE3LDU5IDE3LDI5IiBmaWxsPSIjMDYzQjFGIi8+CiAgICAgICAgICAgIDxwb2x5Z29uIHBvaW50cz0iNDEsMjQgNTcsMzQgNTcsNTQgNDEsNjQgMjUsNTQgMjUsMzQiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzk4RDg0RSIgc3Ryb2tlLXdpZHRoPSIzLjUiLz4KICAgICAgICAgICAgPGNpcmNsZSBjeD0iNDEiIGN5PSI0NCIgcj0iNiIgZmlsbD0iIzE4QjdCMiIvPgogICAgICAgICAgICA8dGV4dCB4PSI3NiIgeT0iNDMiIGZvbnQtZmFtaWx5PSJQcm9tcHQsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTUiIGZvbnQtd2VpZ2h0PSI4MDAiIGZpbGw9IiMwNjNCMUYiPkJBTkdDSEFOPC90ZXh0PgogICAgICAgICAgICA8dGV4dCB4PSI3NiIgeT0iNjAiIGZvbnQtZmFtaWx5PSJQcm9tcHQsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTAuNSIgZm9udC13ZWlnaHQ9IjYwMCIgZmlsbD0iIzBENUMzMSI+Q09MRCBMT0dJU1RJQ1M8L3RleHQ+CiAgICAgICAgPC9zdmc+"
        }
    ],
    "notificationConfig": {
        "notifyEmail": "yuyenpensuk.th@gmail.com",
        "gasWebhookUrl": "https://script.google.com/macros/s/AKfycbxQDPyUj82gGhqlfHl5YGbZAVokEmmDMu2HpudLsjEpiPrltsg_utSR6we3W2epK2ed/exec",
        "web3formsKey": "",
        "lineForwardOption": true
    },
    "inquiries": [
        {
            "id": 1,
            "name": "คุณธนพล (ฝ่ายจัดซื้ออาคาร)",
            "phone": "089-555-1234",
            "line": "@thanapol_eng",
            "topic": "ขอใบเสนอราคางานระบบ M&E / HVAC",
            "detail": "ต้องการประเมินราคาติดตั้งแอร์สี่ทิศทาง 36,000 BTU จำนวน 6 ชุด ย่านรามอินทรา",
            "time": "วันนี้ 10:45 น.",
            "unread": true
        }
    ],
    "cleanedClientLogosV10": true,
    "migratedRealAcCatalogV301": true,
    "migratedFullCatalogV302": true,
    "migratedRealPhotosV304": true,
    "autoRepairedCategoriesV308": true,
    "autoSmoothedProductsV305": true,
    "migratedCatalogGroupsV404": true,
    "ratesCleanBadge": "รับประกันน้ำหยด 30 วัน",
    "ratesInstallBadge": "มาตรฐานวิศวกรรม",
    "ratesNoteText": "มาตรฐานงานติดตั้งระยะ 4 เมตร (ฟรีท่อน้ำยาทองแดงหนา 0.711 มม. 4 ม., รางครอบท่อ Premium 4 ม., สายไฟ มอก., ท่อน้ำทิ้ง PVC สีฟ้า) กรณีเกินระยะ 4 เมตร: ท่อน้ำยาส่วนเกิน 800–1,350 บาท/ม. (ตามขนาด BTU), รางครอบท่อ 300 บาท/ม., สายไฟ 380V 240 บาท/ม., ขาแขวน 30,000–60,000 BTU 800 บาท/ชุด (ทีมวิศวกรจะแจ้งใบเสนอราคายืนยันให้ลูกค้าอนุมัติก่อนเริ่มงานทุกครั้ง)",
    "services": [
        {
            "id": 1,
            "title": "ระบบปรับอากาศและระบายอากาศ",
            "badge": "HVAC & Ventilation",
            "desc": "ออกแบบและติดตั้งแอร์บ้าน แอร์เชิงพาณิชย์ VRV/VRF, Chiller, AHU, FCU งานท่อส่งลม PID Duct และระบบเติมอากาศบริสุทธิ์ ERV",
            "ctaText": "+ ขอใบเสนอราคางานระบบ",
            "action": "cart",
            "cartLabel": "บริการออกแบบและติดตั้งระบบปรับอากาศ / ระบายอากาศ (ประเมินหน้างานฟรี)",
            "img": "https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=900&q=80"
        },
        {
            "id": 2,
            "title": "ระบบสุขาภิบาลและดับเพลิง",
            "badge": "Sanitary & Fire Protection",
            "desc": "ติดตั้งระบบท่อประปา ระบบบำบัดน้ำเสีย ปั๊มน้ำอาคาร ระบบสปริงเกลอร์ดับเพลิง (Fire Sprinkler) และตู้สายฉีดน้ำดับเพลิงตามมาตรฐาน",
            "ctaText": "+ ขอใบเสนอราคางานระบบ",
            "action": "cart",
            "cartLabel": "บริการติดตั้งระบบสุขาภิบาลและดับเพลิง (ประเมินหน้างานฟรี)",
            "img": "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&w=900&q=80"
        },
        {
            "id": 3,
            "title": "งานซ่อมและบำรุงรักษาระบบปรับอากาศ",
            "badge": "Preventive Maintenance",
            "desc": "บริการล้างแอร์รายครั้งและสัญญารายปี (PM) ตรวจเช็กแรงดันน้ำยา ซ่อมแผงวงจร เปลี่ยนคอมเพรสเซอร์ แก้ไขแอร์ไม่เย็น น้ำหยด",
            "ctaText": "+ จองคิวล้าง / ซ่อมแอร์",
            "action": "cart",
            "cartLabel": "บริการล้างและบำรุงรักษาระบบปรับอากาศ (PM)",
            "img": "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80"
        },
        {
            "id": 4,
            "title": "งานซ่อมบำรุงไฟฟ้าและเครื่องกล",
            "badge": "Electrical & Mechanical",
            "desc": "เดินสายไฟเมน ตู้ MDB, ตู้ควบคุมมอเตอร์ (Control Panel) ระบบแสงสว่าง ตรวจวัดโหลดไฟฟ้าด้วยกล้องถ่ายภาพความร้อน (Thermo Scan)",
            "ctaText": "+ ขอใบเสนอราคางานไฟฟ้า",
            "action": "cart",
            "cartLabel": "บริการงานไฟฟ้าและเครื่องกล (ประเมินหน้างานฟรี)",
            "img": "https://images.unsplash.com/photo-1555963966-b7ae5404b6ed?auto=format&fit=crop&w=900&q=80"
        },
        {
            "id": 5,
            "title": "งานติดตั้ง รื้อถอน M&E",
            "badge": "M&E Dismantling & Relocation",
            "desc": "บริการรื้อถอนเครื่องปรับอากาศขนาดใหญ่ ชิลเลอร์ ท่อดักท์ ระบบไฟฟ้า และย้ายจุดติดตั้งเครื่องจักรอย่างปลอดภัยพร้อมเก็บน้ำยาครบถ้วน",
            "ctaText": "+ ขอใบเสนอราคางานรื้อถอน",
            "action": "cart",
            "cartLabel": "บริการงานติดตั้ง / รื้อถอน M&E (ประเมินหน้างานฟรี)",
            "img": "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80"
        },
        {
            "id": 6,
            "title": "จำหน่ายแอร์ทุกยี่ห้อ & อะไหล่แท้",
            "badge": "Genuine HVAC Spare Parts",
            "desc": "ศูนย์รวมเครื่องปรับอากาศ Daikin, Mitsubishi Electric, Carrier, Haier, Gree, LG และอะไหล่แท้ คอมเพรสเซอร์ แผงบอร์ด น้ำยาแอร์ ท่อทองแดง",
            "ctaText": "เลือกดูสินค้าและอะไหล่ทั้งหมด →",
            "action": "products",
            "cartLabel": "",
            "img": "https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=900&q=80"
        }
    ],
    "payment": {
        "bankName": "ธนาคารกสิกรไทย",
        "accountTypeBranch": "บัญชีเงินฝากออมทรัพย์ สำนักงานสาขา โลตัสมีนบุรี 0856",
        "accountName": "บจก. อยู่เย็นเป็นสุข วิศวกรรม",
        "accountNumber": "227-3-47389-3",
        "note": "หลังโอนเงินกรุณาส่งหลักฐานการโอน (สลิป) ผ่านทาง LINE Official หรือโทรแจ้งฝ่ายขายเพื่อยืนยันคิวงานและออกใบกำกับภาษี",
        "qrImg": ""
    },
    "driveBackupConfig": {
        "gasUrl": "",
        "folderName": "Yuyen_Website_Backups",
        "autoBackupOnSave": false,
        "lastBackupAt": "",
        "lastBackupFile": "",
        "lastFolderUrl": ""
    },
    "partsCategories": [
        {
            "id": "parts_comp",
            "label": "คอมเพรสเซอร์"
        },
        {
            "id": "parts_pcb",
            "label": "แผงบอร์ด & อิเล็กทรอนิกส์"
        },
        {
            "id": "parts_pipe",
            "label": "ท่อทองแดง ฉนวน & น้ำยาแอร์"
        },
        {
            "id": "parts_motor",
            "label": "มอเตอร์ พัดลม & แคปรัน"
        },
        {
            "id": "parts_acc",
            "label": "รีโมท & อุปกรณ์ติดตั้ง"
        }
    ],
    "otherCategories": [
        {
            "id": "other_gen",
            "label": "สินค้าทั่วไป"
        },
        {
            "id": "other_elec",
            "label": "อุปกรณ์ไฟฟ้า & โซลาร์"
        },
        {
            "id": "other_pump",
            "label": "ปั๊มน้ำ & ประปา"
        },
        {
            "id": "other_tool",
            "label": "เครื่องมือช่าง"
        },
        {
            "id": "other_home",
            "label": "ของใช้ภายในบ้าน"
        }
    ],
    "ratesSectionBadge": "บริการงานระบบ • ประเมินราคาตามหน้างานจริง",
    "ratesSectionTitle": "รายการบริการล้าง ซ่อม และติดตั้งระบบปรับอากาศ",
    "ratesSectionSubtitle": "ระบุจำนวนรายการที่ต้องการ แล้วกดเพิ่มลงใบเสนอราคา เพื่อให้ทีมวิศวกรประเมินราคาตามสภาพหน้างานจริงได้อย่างแม่นยำ",
    "ratesCleanTitle": "บริการล้างแอร์และบำรุงรักษา",
    "ratesCleanSub": "ระบุจำนวนเครื่องที่ต้องการ เพื่อขอใบเสนอราคา (งานจำนวนมากมีราคาโครงการ)",
    "ratesCleanLabel": "ล้าง/บำรุงรักษา",
    "ratesInstallTitle": "บริการติดตั้ง ย้ายจุด และเติมน้ำยา",
    "ratesInstallSub": "ระบุจำนวนจุด/เครื่องที่ต้องการดำเนินการ ประเมินราคาตามหน้างานจริง",
    "ratesInstallLabel": "ติดตั้ง/ย้าย/เติมน้ำยา",
    "ratesSurveyBtn": "+ นัดสำรวจหน้างานฟรี",
    "ratesGroupOrder": [
        "cleaning",
        "install"
    ]
};

                let prodCatManuallyChosen = false;

        function resolveCategoryIdByRole(role, customCats) {
            const cats = Array.isArray(customCats) && customCats.length > 0
                ? customCats
                : ((typeof appState !== 'undefined' && appState && Array.isArray(appState.categories) && appState.categories.length > 0)
                    ? appState.categories
                    : defaultState.categories);
            const findBy = (pred, fallbackId) => {
                const hit = cats.find(pred);
                return hit ? hit.id : fallbackId;
            };
            if (role === 'wall') return findBy(c => c.id === 'wall' || /ติดผนัง|wall/i.test(c.label || ''), 'wall');
            if (role === 'cassette') return findBy(c => c.id === 'cat_1797424889253' || /สี่ทิศทาง|4\s*ทิศทาง|cassette/i.test(c.label || ''), 'cat_1797424889253');
            if (role === 'ceiling') return findBy(c => c.id === 'cat_1797424910167' || (/แขวนใต้ฝ้า|ceiling/i.test(c.label || '') && !/ตั้งพื้น|floor/i.test(c.label || '')), 'cat_1797424910167');
            if (role === 'duct') return findBy(c => c.id === 'duct' || /ต่อท่อลม|duct/i.test(c.label || ''), 'duct');
            if (role === 'floor') return findBy(c => c.id === 'floor' || /ตั้งพื้น|ตู้ตั้ง|floor/i.test(c.label || ''), 'floor');
            if (role === 'vrv') return findBy(c => c.id === 'vrv' || /vrv|vrf/i.test(c.label || ''), 'vrv');
            if (role === 'purifier') return findBy(c => c.id === 'cat_1797430717869' || /ฟอกอากาศ|purifier/i.test(c.label || ''), 'cat_1797430717869');
            if (role === 'parts') return findBy(c => c.id === 'parts' || /อะไหล่|อุปกรณ์|parts/i.test(c.label || ''), 'parts');
            return '';
        }

        function normalizeCategoryId(rawCat, customCats) {
            const s = String(rawCat || '').trim();
            if (!s) return resolveCategoryIdByRole('wall', customCats);
            if (s === 'all') return 'all';
            const cats = Array.isArray(customCats) && customCats.length > 0
                ? customCats
                : ((typeof appState !== 'undefined' && appState && Array.isArray(appState.categories) && appState.categories.length > 0)
                    ? appState.categories
                    : defaultState.categories);
            if (cats.some(c => c.id === s)) return s;
            if (s.toLowerCase() === 'cassette') return resolveCategoryIdByRole('cassette', cats);
            const byLabel = cats.find(c => String(c.label || '').trim().toLowerCase() === s.toLowerCase());
            if (byLabel) return byLabel.id;
            return s;
        }

        // Detects the true HVAC category from real Thai AC model codes & Thai/English keywords

        function loadInitialState() {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                try {
                    const parsed = JSON.parse(raw);
                    return mergeWithDefaults(parsed);
                } catch (e) {}
            }
            return mergeWithDefaults(JSON.parse(JSON.stringify(defaultState)));
        }

        // Pure-JS SHA-256 (works identically on HTTPS and file:// origins)
        function sha256Hex(ascii) {
            function rightRotate(value, amount) {
                return (value >>> amount) | (value << (32 - amount));
            }
            const mathPow = Math.pow;
            const maxWord = mathPow(2, 32);
            let result = '';
            const words = [];
            const utf8 = unescape(encodeURIComponent(String(ascii || '')));
            const asciiBitLength = utf8.length * 8;
            let hash = sha256Hex._h = sha256Hex._h || [];
            let k = sha256Hex._k = sha256Hex._k || [];
            let primeCounter = k.length;
            const isComposite = {};
            for (let candidate = 2; primeCounter < 64; candidate++) {
                if (!isComposite[candidate]) {
                    for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
                    hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
                    k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
                }
            }
            const bytes = utf8 + '\x80';
            let padded = bytes;
            while (padded.length % 64 - 56) padded += '\x00';
            for (let i = 0; i < padded.length; i++) {
                const j = padded.charCodeAt(i);
                words[i >> 2] |= j << ((3 - i) % 4) * 8;
            }
            words[words.length] = ((asciiBitLength / maxWord) | 0);
            words[words.length] = (asciiBitLength | 0);
            const h = hash.slice(0);
            for (let j = 0; j < words.length;) {
                const w = words.slice(j, j += 16);
                const oldHash = h.slice(0);
                for (let i = 0; i < 64; i++) {
                    const w15 = w[i - 15], w2 = w[i - 2];
                    const a = h[0], e = h[4];
                    const temp1 = h[7]
                        + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
                        + ((e & h[5]) ^ ((~e) & h[6]))
                        + k[i]
                        + (w[i] = (i < 16) ? w[i] : (
                            w[i - 16]
                            + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
                            + w[i - 7]
                            + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
                        ) | 0);
                    const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
                        + ((a & h[1]) ^ (a & h[2]) ^ (h[1] & h[2]));
                    h.unshift((temp1 + temp2) | 0);
                    h.pop();
                    h[4] = (h[4] + temp1) | 0;
                }
                for (let i = 0; i < 8; i++) h[i] = (h[i] + oldHash[i]) | 0;
            }
            for (let i = 0; i < 8; i++) {
                for (let j = 3; j + 1; j--) {
                    const b = (h[i] >> (j * 8)) & 255;
                    result += ((b < 16) ? '0' : '') + b.toString(16);
                }
            }
            return result;
        }

        const DEFAULT_FIRST_SALT = 'yuyen_v4_init_2026';
        // Precomputed SHA-256 hash of initial setup passphrase so no plaintext password is stored in source
        const DEFAULT_FIRST_HASH = '249318ff25b3a1d8d392ac5d7d9dfe42b5c3655b3b63d8ee8a11401b4ed1e4e4';

        function hashAdminPassword(password, salt) {
            return sha256Hex(String(salt || '') + ':' + String(password || ''));
        }

        function generateAuthSalt() {
            if (window.crypto && window.crypto.getRandomValues) {
                const arr = new Uint8Array(12);
                window.crypto.getRandomValues(arr);
                return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
            }
            return 'salt_' + Date.now() + '_' + Math.random().toString(36).slice(2);
        }

        function getStoredAuth() {
            try {
                const raw = localStorage.getItem(AUTH_STORAGE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && parsed.user && parsed.passHash && parsed.salt) {
                        return { user: parsed.user, salt: parsed.salt, passHash: parsed.passHash, changed: parsed.changed !== false };
                    }
                    // Migrate legacy plaintext auth record in localStorage to salted SHA-256
                    if (parsed && parsed.user && parsed.pass) {
                        const salt = generateAuthSalt();
                        const passHash = hashAdminPassword(parsed.pass, salt);
                        const migrated = { user: parsed.user, salt, passHash, changed: !!parsed.changed };
                        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(migrated));
                        return migrated;
                    }
                }
            } catch (e) {}
            return { user: 'admin', salt: DEFAULT_FIRST_SALT, passHash: DEFAULT_FIRST_HASH, changed: true };
        }

        function stripSensitiveState(stateObj) {
            const copy = JSON.parse(JSON.stringify(stateObj || {}));
            delete copy.adminUser;
            delete copy.adminPass;
            delete copy.adminPassHash;
            delete copy.adminSalt;
            if (copy.notificationConfig) {
                delete copy.notificationConfig.adminSecretKey;
            }
            return copy;
        }

        function mergeWithDefaults(parsed) {
            const base = JSON.parse(JSON.stringify(defaultState));
            const merged = Object.assign(base, parsed || {});
            merged.notificationConfig = Object.assign({}, defaultState.notificationConfig, (parsed && parsed.notificationConfig) || {});
            if (!(merged.notificationConfig.gasWebhookUrl || '').trim() && (PUBLIC_CLOUD_GAS_URL || defaultState.notificationConfig.gasWebhookUrl)) {
                merged.notificationConfig.gasWebhookUrl = defaultState.notificationConfig.gasWebhookUrl;
            }
            if (!Array.isArray(merged.clients) || merged.clients.length === 0) merged.clients = JSON.parse(JSON.stringify(defaultState.clients));
            if (!Array.isArray(merged.trustStats) || merged.trustStats.length < 3) merged.trustStats = JSON.parse(JSON.stringify(defaultState.trustStats));
            if (!Array.isArray(merged.features) || merged.features.length < 4) merged.features = JSON.parse(JSON.stringify(defaultState.features));
            if (!Array.isArray(merged.ratesCleaning)) merged.ratesCleaning = JSON.parse(JSON.stringify(defaultState.ratesCleaning));
            if (!Array.isArray(merged.ratesInstall)) merged.ratesInstall = JSON.parse(JSON.stringify(defaultState.ratesInstall));
            if (!Array.isArray(merged.services) || merged.services.length === 0) merged.services = JSON.parse(JSON.stringify(defaultState.services));
            if (!merged.ratesCleanBadge) merged.ratesCleanBadge = defaultState.ratesCleanBadge;
            if (!merged.ratesInstallBadge) merged.ratesInstallBadge = defaultState.ratesInstallBadge;
            if (!merged.ratesNoteText) merged.ratesNoteText = defaultState.ratesNoteText;
            ['ratesSectionBadge','ratesSectionTitle','ratesSectionSubtitle','ratesCleanTitle','ratesCleanSub','ratesCleanLabel','ratesInstallTitle','ratesInstallSub','ratesInstallLabel','ratesSurveyBtn'].forEach(k => {
                if (!merged[k]) merged[k] = defaultState[k];
            });
            if (!Array.isArray(merged.ratesGroupOrder) || merged.ratesGroupOrder.length < 2) {
                merged.ratesGroupOrder = JSON.parse(JSON.stringify(defaultState.ratesGroupOrder));
            }
            merged.payment = Object.assign({}, JSON.parse(JSON.stringify(defaultState.payment)), (parsed && parsed.payment) || {});
            if (String(merged.payment.accountName || '').trim() === 'บจก. อยู่เย็นเป็นสุข วิศกรรม') {
                merged.payment.accountName = 'บจก. อยู่เย็นเป็นสุข วิศวกรรม';
            }
            if (parsed && parsed.adminPass) {
                try {
                    const curRaw = localStorage.getItem(AUTH_STORAGE_KEY);
                    if (!curRaw) {
                        const salt = generateAuthSalt();
                        const passHash = hashAdminPassword(parsed.adminPass, salt);
                        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({
                            user: parsed.adminUser || 'admin',
                            salt,
                            passHash,
                            changed: true
                        }));
                    }
                } catch (e) {}
            }
            delete merged.adminUser;
            delete merged.adminPass;
            if (merged.notificationConfig) delete merged.notificationConfig.adminSecretKey;
            merged.driveBackupConfig = Object.assign({}, JSON.parse(JSON.stringify(defaultState.driveBackupConfig)), (parsed && parsed.driveBackupConfig) || {});
            // V.4.04 Non-destructive 3-group separation: เครื่องปรับอากาศ (ac) / อะไหล่แอร์ (parts) / สินค้าอื่นๆ (other)
            if (!Array.isArray(merged.partsCategories) || merged.partsCategories.length === 0) {
                merged.partsCategories = JSON.parse(JSON.stringify(defaultState.partsCategories));
            }
            if (!Array.isArray(merged.otherCategories) || merged.otherCategories.length === 0) {
                merged.otherCategories = JSON.parse(JSON.stringify(defaultState.otherCategories));
            }
            if (!parsed || !parsed.migratedCatalogGroupsV404) {
                merged.brands = (merged.brands || []).filter(b => String(b || '').trim() !== 'อะไหล่แท้');
                if (merged.brands.length === 0) merged.brands = [...defaultState.brands];
                merged.categories = (merged.categories || []).filter(c => c && c.id !== 'parts');
                if (merged.categories.length === 0) merged.categories = JSON.parse(JSON.stringify(defaultState.categories));
                merged.migratedCatalogGroupsV404 = true;
            }
            // V.4.10/V.5.01 Non-destructive auto-insert of 5 verified Daikin models (+20% rounded to nearest 100)
            // Skips when loading directly from Public Cloud Sync so cloud backup stays 100% authoritative!
            if ((!parsed || (!parsed.migratedDaikinBbairV410 && !parsed._fromPublicCloudSync))) {
                const targetIds = [1091, 1092, 1093, 1094, 1095];
                const existingIds = new Set((merged.products || []).map(p => Number(p.id)));
                const existingNames = new Set((merged.products || []).map(p => String(p.name || '').trim().toLowerCase()));
                const toInsert = (defaultState.products || []).filter(p =>
                    targetIds.includes(Number(p.id))
                    && !existingIds.has(Number(p.id))
                    && !existingNames.has(String(p.name || '').trim().toLowerCase())
                );
                if (toInsert.length > 0) {
                    merged.products = [...(merged.products || []), ...JSON.parse(JSON.stringify(toInsert))];
                }
                if (!merged.ratesNoteText || merged.ratesNoteText.indexOf('0.711') === -1) {
                    merged.ratesNoteText = defaultState.ratesNoteText;
                }
                merged.migratedDaikinBbairV410 = true;
            }
            merged.products = (merged.products || []).map(p => {
                const grp = (p.group === 'ac' || p.group === 'parts' || p.group === 'other')
                    ? p.group
                    : ((p.cat === 'parts' || p.brand === 'อะไหล่แท้') ? 'parts' : 'ac');
                let catId = p.cat || '';
                if (grp === 'parts' && (!catId || catId === 'parts')) {
                    const nm = String(p.name || '');
                    if (/คอมเพรสเซอร์/i.test(nm)) catId = 'parts_comp';
                    else if (/แผงบอร์ด|บอร์ด|pcb/i.test(nm)) catId = 'parts_pcb';
                    else if (/ท่อทองแดง|ฉนวน|น้ำยา/i.test(nm)) catId = 'parts_pipe';
                    else if (/มอเตอร์|พัดลม|แคปรัน/i.test(nm)) catId = 'parts_motor';
                    else catId = 'parts_acc';
                } else if (grp === 'other' && !catId) {
                    catId = (merged.otherCategories[0] && merged.otherCategories[0].id) || 'other_gen';
                } else if (grp === 'ac') {
                    catId = normalizeCategoryId(catId, merged.categories);
                }
                const unitLbl = (p.unit || '').trim() || (grp === 'ac' ? 'เครื่อง' : (grp === 'parts' ? 'ชุด' : 'ชิ้น'));
                return { ...p, group: grp, cat: catId, unit: unitLbl };
            });
            merged.categories = (merged.categories || []).filter(c => c && c.id !== 'parts');
            if (!Array.isArray(merged.news)) {
                merged.news = JSON.parse(JSON.stringify(defaultState.news));
            } else {
                const defaultNewsMap = {};
                defaultState.news.forEach(dn => { defaultNewsMap[dn.id] = dn; });
                merged.news = merged.news.map(n => {
                    const def = defaultNewsMap[n.id];
                    if (def) {
                        if (!n.content) n.content = def.content;
                        if (!n.date) n.date = def.date;
                    }
                    return n;
                });
            }
            // V.1.10 One-time warranty migration: 5 ปี -> 1 ปี (user remains free to edit anytime)
            if (!parsed || !parsed.migratedWarrantyV10) {
                if (merged.trustStats && merged.trustStats[2]) {
                    if (String(merged.trustStats[2].val || '').trim() === '5 ปี') {
                        merged.trustStats[2].val = '1 ปี';
                        merged.trustStats[2].title = 'รับประกันงานติดตั้ง';
                        merged.trustStats[2].sub = 'ดูแลหลังการขายโดยทีมช่างบริษัท';
                    }
                }
                merged.migratedWarrantyV10 = true;
            }
            // V.1.10 Custom Brands list (auto-sync with existing products)
            if (!Array.isArray(merged.brands) || merged.brands.length === 0) {
                merged.brands = [...defaultState.brands];
            }
            (merged.products || []).forEach(p => {
                const isAc = (!p.group && p.cat !== 'parts' && p.brand !== 'อะไหล่แท้') || p.group === 'ac';
                if (isAc && p.brand && p.brand !== 'อะไหล่แท้' && !merged.brands.includes(p.brand)) merged.brands.push(p.brand);
            });
            // V.1.10 Normalize gallery multi-photo arrays & descriptions
            const defaultGalMap = {};
            [...defaultState.projects, ...defaultState.behind].forEach(d => { defaultGalMap[d.id] = d; });
            ['projects', 'behind'].forEach(key => {
                if (!Array.isArray(merged[key])) merged[key] = JSON.parse(JSON.stringify(defaultState[key]));
                merged[key] = merged[key].map(item => {
                    const def = defaultGalMap[item.id];
                    const desc = (item.desc !== undefined && item.desc !== null) ? item.desc : (def ? def.desc : '');
                    let photos = Array.isArray(item.photos) && item.photos.length > 0
                        ? item.photos.map(ph => typeof ph === 'string' ? { img: ph, caption: '' } : { img: ph.img, caption: ph.caption || '' })
                        : (item.img ? [{ img: item.img, caption: '' }] : []);
                    const cover = (photos[0] && photos[0].img) ? photos[0].img : (item.img || '');
                    return { ...item, desc, img: cover, photos };
                });
            });
            // V.2.01 Custom AC Categories (preserve existing product categories)
            if (!Array.isArray(merged.categories) || merged.categories.length === 0) {
                merged.categories = JSON.parse(JSON.stringify(defaultState.categories));
            }
            (merged.products || []).forEach(p => {
                const isAc = (!p.group && p.cat !== 'parts' && p.brand !== 'อะไหล่แท้') || p.group === 'ac';
                if (isAc && p.cat && p.cat !== 'parts') {
                    p.cat = normalizeCategoryId(p.cat, merged.categories);
                    if (!merged.categories.some(c => c.id === p.cat)) {
                        merged.categories.push({ id: p.cat, label: p.cat });
                    }
                }
            });
            // V.2.01 Hero Multi-Image Slideshow (migrate legacy single heroBg if present)
            if (!Array.isArray(merged.heroSlides) || merged.heroSlides.length === 0) {
                merged.heroSlides = JSON.parse(JSON.stringify(defaultState.heroSlides));
                if (merged.heroBg) {
                    merged.heroSlides[0] = { id: 901, img: merged.heroBg, label: 'ภาพพื้นหลังหลักที่อัปโหลด' };
                }
            }
            if (merged.heroSlideInterval === undefined || merged.heroSlideInterval === null) {
                merged.heroSlideInterval = defaultState.heroSlideInterval;
            }
            // V.2.03 Service Rates Default Units (Accessories section removed)
            merged.ratesAccessories = [];
            (merged.ratesCleaning || []).forEach(r => { if (!r.unit) r.unit = 'เครื่อง'; });
            (merged.ratesInstall || []).forEach(r => { if (!r.unit) r.unit = 'เครื่อง'; });
            // V.3.02 One-time upgrade: restore original models, populate Duct/Floor/Purifier/Cassette/Ceiling (leave VRV/VRF empty), remove duplicate 'cassette' tab
            if (!parsed || !parsed.migratedFullCatalogV302) {
                merged.categories = JSON.parse(JSON.stringify(defaultState.categories));
                merged.products = JSON.parse(JSON.stringify(defaultState.products));
                merged.migratedFullCatalogV302 = true;
            }
            // V.3.04 One-time upgrade: replace drawn illustrations with real photographs
            if (!parsed || !parsed.migratedRealPhotosV304) {
                const realPhotoMap = {};
                defaultState.products.forEach(dp => { realPhotoMap[dp.id] = dp.img; });
                merged.products = (merged.products || []).map(p => {
                    if (realPhotoMap[p.id] && String(p.img || '').startsWith('data:image/jpeg')) {
                        return { ...p, img: realPhotoMap[p.id] };
                    }
                    return p;
                });
                merged.migratedRealPhotosV304 = true;
            }
            // V.2.02 Monthly Promotion Popup
            merged.promo = Object.assign({}, JSON.parse(JSON.stringify(defaultState.promo)), parsed.promo || {});
            if (!Array.isArray(merged.promo.highlights)) {
                merged.promo.highlights = JSON.parse(JSON.stringify(defaultState.promo.highlights));
            }
            return merged;
        }

        let appState = loadInitialState();
        let priceMode = 'unit';
        let activeCatalogGroup = 'ac';   // Frontend active group: 'ac' | 'parts' | 'other'
        let activeAdminProdGroup = 'ac'; // Admin Tab 4 active group: 'ac' | 'parts' | 'other'
        let selectedCategory = 'all';
        let cart = [];
        let isAdminLoggedIn = false;
        let pendingAdminTab = 'inbox';
        let currentCaptchaCode = '';

        function setActiveNav(el) {
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('nav-pill-active'));
            if (el) el.classList.add('nav-pill-active');
        }

        function handleHomeNavClick(el) {
            if (el) {
                setActiveNav(el);
            } else {
                const homeNav = document.querySelector('.nav-item[data-nav="home"]');
                if (homeNav) setActiveNav(homeNav);
            }
            // Item 1 (V.3.09): Always show the Monthly AC Promotion Popup until user closes it manually
            openPromoModal(true);
        }

        /* ==================== DUAL-LAYER HD STORAGE ENGINE (V.3.05: IndexedDB + LocalStorage) ==================== */
        const IDB_DB_NAME = 'YuyenWebsiteHDStorage_v305';
        const IDB_STORE_NAME = 'siteState';
        const IDB_RECORD_KEY = 'appState_main';

        function openYuyenIDB() {
            return new Promise((resolve, reject) => {
                if (!window.indexedDB) return resolve(null);
                try {
                    const req = indexedDB.open(IDB_DB_NAME, 1);
                    req.onupgradeneeded = () => {
                        const db = req.result;
                        if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
                            db.createObjectStore(IDB_STORE_NAME);
                        }
                    };
                    req.onsuccess = () => resolve(req.result);
                    req.onerror = () => resolve(null);
                } catch (e) { resolve(null); }
            });
        }

        async function saveStateToIDB(stateObj) {
            try {
                const db = await openYuyenIDB();
                if (!db) return false;
                return await new Promise((resolve) => {
                    const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
                    tx.objectStore(IDB_STORE_NAME).put({ updatedAt: Date.now(), data: stateObj }, IDB_RECORD_KEY);
                    tx.oncomplete = () => resolve(true);
                    tx.onerror = () => resolve(false);
                });
            } catch (e) { return false; }
        }

        async function loadStateFromIDB() {
            try {
                const db = await openYuyenIDB();
                if (!db) return null;
                return await new Promise((resolve) => {
                    const tx = db.transaction(IDB_STORE_NAME, 'readonly');
                    const req = tx.objectStore(IDB_STORE_NAME).get(IDB_RECORD_KEY);
                    req.onsuccess = () => resolve(req.result || null);
                    req.onerror = () => resolve(null);
                });
            } catch (e) { return null; }
        }
