/*
 ===== 版本紀錄（最新在最上面）=====
 檔名：order.js（客人用手機點餐、付款；由 index.html 載入）　｜　放在 GitHub Pages：menu　｜　後端：Supabase 雲端小程式 order
 2026-12-30-01  新建（負責人 12/30「可以開始寫」，照預覽第六版）：先選內用座位或外帶 → 菜單點品項 → 清單 → 付款（優惠券、儲值點數可填、LINE Pay 或櫃檯付款、發票）→ 訂單狀態。
                加入已有人的桌子也可以填人數；發票欄寫「請輸入載具 / 統一編號 / 捐贈碼」。中、英、日、韓四種語言。
                資料庫設定 phone_order_open＝on 才會出現（換掉 iCHEF 後打開）；之前只有櫃檯產生的測試連結看得到。
 時間為 Claude 交付檔案的台灣時間。
 ====================================
 這個檔案是公開的：不放任何金鑰、桌號、會員資料。金額只是給客人看，實際金額由後端重算。
 用到 index.html 的：lang、lastData、pick()、vName()、esc()。
*/
(function () {
var API = 'https://bgzmfkcxnlrdtbwgjcpv.supabase.co/functions/v1/order', GAP = 20, STEP = 10, KEEP = 'mt_order', MINE = 'mt_orders';
// ---------- 文字：中文當鑰匙，後面是英、日、韓 ----------
var W = {
'內用':['Dine in','店内で飲食','매장 이용'],'外帶':['Takeaway','お持ち帰り','포장'],'瀏覽菜單':['View menu','メニューを見る','메뉴 보기'],'稍後取餐':['Pick up later','時間を指定して受け取る','나중에 수령'],
'取餐時間':['Pickup time','受け取り時間','수령 시간'],'時':['h','時','시'],'分':['min','分','분'],'改為儘快製作':['Prepare as soon as possible','できるだけ早く作る','가능한 빨리 준비'],'儘快製作':['As soon as possible','できるだけ早く','가능한 빨리'],
'{t} 取餐':['Pickup at {t}','{t} 受け取り','{t} 수령'],'請選擇您的座位':['Please choose your seat','お席をお選びください','좌석을 선택해 주세요'],'{n} 樓':['{n}F','{n}階','{n}층'],'戶外':['Outdoor','屋外席','야외'],
'三樓限儲值會員':['3F is for members with stored value','3階はチャージ会員専用です','3층은 충전 회원 전용입니다'],'登入會員後即可選擇三樓座位。':['Log in to choose a seat on 3F.','ログインすると3階の席を選べます。','로그인하시면 3층 좌석을 선택할 수 있습니다.'],
'此會員尚無儲值紀錄，請選擇其他樓層。':['No stored value on this account. Please choose another floor.','チャージ履歴がありません。ほかの階をお選びください。','충전 내역이 없습니다. 다른 층을 선택해 주세요.'],
'會員登入':['Member login','会員ログイン','회원 로그인'],'使用中':['In use','使用中','사용 중'],'空桌':['Available','空席','빈자리'],'已選擇':['Selected','選択中','선택됨'],'用餐人數':['Guests','人数','인원'],'新增用餐人數':['Guests to add','追加する人数','추가 인원'],
'若同行者已登記您的人數，請選擇 0。':['Choose 0 if someone in your party has already counted you.','同行の方がすでに人数を登録済みの場合は 0 をお選びください。','일행이 이미 인원을 등록했다면 0을 선택해 주세요.'],
'同桌加點':['Adding to your table','同じテーブルに追加','같은 테이블 추가 주문'],'本次加點將併入此桌的訂單。':['This order will be added to your table.','このテーブルの注文に追加されます。','이 테이블의 주문에 추가됩니다.'],
'此座位使用中':['This seat is in use','この席は使用中です','사용 중인 좌석입니다'],'請問您與此桌為同行顧客嗎？':['Are you with the guests at this table?','このテーブルのお客様とご一緒ですか？','이 테이블 손님과 일행이신가요?'],'是，加入此桌':['Yes, join this table','はい、同席します','네, 합석합니다'],'否，重新選擇座位':['No, choose another seat','いいえ、選び直します','아니요, 다시 선택'],
'請選擇座位':['Choose a seat','席をお選びください','좌석을 선택해 주세요'],'請選擇人數':['Choose the number of guests','人数をお選びください','인원을 선택해 주세요'],'開始點餐':['Start ordering','注文を始める','주문 시작'],'完成，返回點餐清單':['Done, back to your order','完了、注文リストへ戻る','완료, 주문 목록으로'],
'尚未選擇座位或外帶':['Dine in or takeaway not chosen','席・お持ち帰りが未選択です','좌석 또는 포장을 선택해 주세요'],'變更':['Change','変更','변경'],'選擇':['Choose','選択','선택'],'{n} 人':['{n} guests','{n}名','{n}명'],
'目前非手機點餐時間':['Phone ordering is closed now','ただいまモバイル注文の受付時間外です','지금은 모바일 주문 시간이 아닙니다'],'手機點餐時間為 {a} 至 {b}。您仍可瀏覽菜單。':['Phone ordering is open from {a} to {b}. You can still view the menu.','モバイル注文の受付は {a}〜{b} です。メニューはご覧いただけます。','모바일 주문 시간은 {a}~{b}입니다. 메뉴는 계속 보실 수 있습니다.'],
'請至一樓櫃檯點餐':['Please order at the counter on 1F','1階カウンターでご注文ください','1층 카운터에서 주문해 주세요'],'手機點餐服務暫停中。您仍可瀏覽菜單。':['Phone ordering is paused. You can still view the menu.','モバイル注文は一時停止中です。メニューはご覧いただけます。','모바일 주문이 일시 중지되었습니다. 메뉴는 계속 보실 수 있습니다.'],
'查看點餐清單（{n}）':['View order ({n})','注文リストを見る（{n}）','주문 목록 보기 ({n})'],'限櫃檯點購':['Order at counter','カウンターで注文','카운터에서 주문'],'酒精飲品請至櫃檯點購。':['Please order alcoholic drinks at the counter.','アルコール類はカウンターでご注文ください。','주류는 카운터에서 주문해 주세요.'],
'數量':['Quantity','数量','수량'],'備註':['Note','備考','요청 사항'],'加入清單':['Add to order','リストに追加','목록에 담기'],'取消':['Cancel','キャンセル','취소'],'少冰':['Less ice','氷少なめ','얼음 적게'],'加冰':['Extra ice','氷多め','얼음 추가'],'加糖':['Add sugar','砂糖を追加','설탕 추가'],
'返回':['Back','戻る','뒤로'],'點餐清單':['Your order','注文リスト','주문 목록'],'尚未加入品項。':['No items yet.','まだ商品がありません。','담은 메뉴가 없습니다.'],'繼續加點':['Add more items','さらに追加する','더 담기'],'減少':['Decrease','減らす','줄이기'],'增加':['Increase','増やす','늘리기'],
'下一步：付款':['Next: payment','次へ：お支払い','다음: 결제'],'下一步：選擇座位或外帶':['Next: dine in or takeaway','次へ：席・お持ち帰りの選択','다음: 좌석 또는 포장 선택'],'低消為每人一杯飲品，{n} 位尚需加點 {m} 杯。':['Minimum order is one drink per guest. Please add {m} more for {n} guests.','お一人様1ドリンクの注文をお願いしております。{n}名様であと{m}杯必要です。','1인 1음료 주문입니다. {n}명 기준 {m}잔을 더 주문해 주세요.'],
'{x} 已售完，已自清單移除。':['{x} is sold out and was removed from your order.','{x} は売り切れのため、リストから削除しました。','{x}은(는) 품절되어 목록에서 삭제되었습니다.'],
'付款':['Payment','お支払い','결제'],'會員：{x}':['Member: {x}','会員：{x}','회원: {x}'],'優惠券':['Coupons','クーポン','쿠폰'],'可用 {n} 張':['{n} available','{n}枚利用可','{n}장 사용 가능'],'，不適用於本次品項':[', not valid for these items','（今回の商品には使えません）',', 이번 메뉴에는 사용 불가'],'儲值點數':['Stored points','チャージポイント','충전 포인트'],'可用 {n} 點':['{n} available','{n}ポイント利用可','{n}포인트 사용 가능'],
'本次折抵點數（1 點折抵 1 元）':['Points to use (1 point = NT$1)','利用ポイント（1ポイント＝1元）','사용할 포인트 (1포인트 = 1원(NT$))'],'全額折抵':['Use maximum','最大まで使う','최대 사용'],'本次最多可折抵 {n} 點':['You can use up to {n} points','今回は最大 {n} ポイントまで使えます','최대 {n}포인트까지 사용할 수 있습니다'],'點數餘額為 {n} 點':['Your balance is {n} points','残高は {n} ポイントです','잔액은 {n}포인트입니다'],
'折抵後餘額 {n} 點':['Balance after use: {n} points','利用後の残高 {n} ポイント','사용 후 잔액 {n}포인트'],'不使用請留空白':['Leave blank if not using','使わない場合は空欄のままにしてください','사용하지 않으면 비워 두세요'],'會員登入，使用優惠券或儲值點數':['Log in to use coupons or points','ログインしてクーポン・ポイントを使う','로그인하고 쿠폰·포인트 사용'],
'付款方式':['Payment method','お支払い方法','결제 방법'],'其餘 {m} 的付款方式':['How to pay the remaining {m}','残り {m} のお支払い方法','나머지 {m} 결제 방법'],'將開啟 LINE 進行付款':['Opens LINE to pay','LINE を開いてお支払い','LINE을 열어 결제합니다'],'櫃檯付款':['Pay at the counter','カウンターで支払う','카운터 결제'],'接受現金與信用卡，付款後開始製作':['Cash or card. We start preparing after payment.','現金・カード可。お支払い後にお作りします。','현금·카드 가능, 결제 후 준비를 시작합니다'],
'發票':['Receipt (invoice)','レシート（発票）','영수증 (발표)'],'紙本發票':['Paper','紙','종이'],'請輸入載具 / 統一編號 / 捐贈碼':['Carrier / company tax ID / donation code','台湾のキャリア / 統一編号 / 寄付コード','대만 캐리어 / 사업자번호 / 기부 코드'],'載具':['Mobile carrier','キャリア','캐리어'],'統一編號':['Company tax ID','統一編号','사업자번호'],'捐贈發票':['Donate','寄付する','기부'],
'送餐時一併提供':['Provided with your order','お食事と一緒にお渡しします','음식과 함께 드립니다'],'發票將存入載具，不列印紙本':['Saved to your carrier. No paper copy.','キャリアに保存され、紙は発行されません','캐리어에 저장되며 종이는 발행되지 않습니다'],'列印紙本，送餐時一併提供':['Paper copy provided with your order','紙で発行し、お食事と一緒にお渡しします','종이로 발행하여 음식과 함께 드립니다'],'發票將捐贈，不列印紙本':['Donated. No paper copy.','寄付され、紙は発行されません','기부되며 종이는 발행되지 않습니다'],
'如需捐贈，請按「捐贈發票」。統一編號為 8 位數字。':['To donate, tap “Donate”. A company tax ID has 8 digits.','寄付する場合は「寄付する」を押してください。統一編号は8桁です。','기부하려면 “기부”를 눌러 주세요. 사업자번호는 8자리입니다.'],'統一編號不正確，請重新確認。':['This company tax ID is not valid. Please check it.','統一編号が正しくありません。ご確認ください。','사업자번호가 올바르지 않습니다. 다시 확인해 주세요.'],
'格式不正確。載具為 / 開頭共 8 碼，統一編號為 8 位數字，捐贈碼為 3 至 7 位數字。':['Not valid. A carrier starts with “/” (8 characters), a tax ID has 8 digits, a donation code has 3 to 7 digits.','形式が正しくありません。キャリアは「/」で始まる8文字、統一編号は8桁、寄付コードは3〜7桁です。','형식이 올바르지 않습니다. 캐리어는 "/"로 시작하는 8자, 사업자번호는 8자리, 기부 코드는 3~7자리입니다.'],
'載具或統一編號請於櫃檯付款時提供。':['Please give your carrier or tax ID when you pay at the counter.','キャリア・統一編号はカウンターでお支払いの際にお知らせください。','캐리어나 사업자번호는 카운터에서 결제할 때 알려 주세요.'],'儲值點數與優惠券折抵的金額已於儲值時開立發票，本次不再開立。':['A receipt was already issued when you topped up, so none is issued for points or coupons.','ポイント・クーポン分はチャージ時に発票を発行済みのため、今回は発行されません。','포인트·쿠폰 금액은 충전 시 영수증이 발행되어 이번에는 발행되지 않습니다.'],
'小計':['Subtotal','小計','소계'],'優惠券 {n} 張':['Coupons × {n}','クーポン {n}枚','쿠폰 {n}장'],'儲值 {n} 點':['{n} points','{n} ポイント','{n}포인트'],'櫃檯應付':['Pay at counter','カウンターでのお支払い','카운터 결제 금액'],'應付金額':['Amount due','お支払い金額','결제 금액'],'確認扣款':['Confirm','確定する','확인'],'送出訂單，至櫃檯付款':['Place order, pay at counter','注文してカウンターで支払う','주문하고 카운터에서 결제'],'用 LINE Pay 付款':['Pay with LINE Pay','LINE Pay で支払う','LINE Pay로 결제'],'處理中…':['Processing…','処理中…','처리 중…'],
'取餐時間過近':['Pickup time is too soon','受け取り時間が近すぎます','수령 시간이 너무 가깝습니다'],'您選擇的 {t} 距離現在已不足 {n} 分鐘，請重新選擇。':['{t} is less than {n} minutes away. Please choose again.','ご指定の {t} まで {n} 分を切っています。選び直してください。','선택하신 {t}까지 {n}분이 남지 않았습니다. 다시 선택해 주세요.'],'重新選擇時間':['Choose another time','時間を選び直す','시간 다시 선택'],
'訂單已退款':['Refunded','返金済み','환불 완료'],'訂單已取消':['Order cancelled','注文はキャンセルされました','주문이 취소되었습니다'],'請至一樓櫃檯付款':['Please pay at the counter on 1F','1階カウンターでお支払いください','1층 카운터에서 결제해 주세요'],'外帶訂單已成立':['Takeaway order placed','お持ち帰りの注文を承りました','포장 주문이 접수되었습니다'],'餐點將送至您的座位':['We will bring your order to your seat','お席までお持ちします','좌석으로 가져다 드립니다'],'等待 LINE Pay 付款':['Waiting for LINE Pay','LINE Pay のお支払いを待っています','LINE Pay 결제 대기 중'],'正在確認付款':['Confirming your payment','お支払いを確認しています','결제를 확인하고 있습니다'],'店員正在調整您的訂單':['Our staff is updating your order','スタッフが注文を変更しています','직원이 주문을 변경하고 있습니다'],
'款項將退回原付款方式':['The payment will be returned the way you paid','お支払い方法に応じて返金されます','결제하신 방법으로 환불됩니다'],'請向店員出示單號':['Please show this number to our staff','この番号をスタッフにお見せください','직원에게 이 번호를 보여 주세요'],'請稍候，勿重複付款。':['Please wait and do not pay again.','しばらくお待ちください。再度お支払いにならないでください。','잠시 기다려 주세요. 다시 결제하지 마세요.'],'付款完成後請返回此頁。':['Return to this page after paying.','お支払い後、この画面にお戻りください。','결제 후 이 화면으로 돌아와 주세요.'],
'重新開啟 LINE Pay':['Open LINE Pay again','LINE Pay をもう一度開く','LINE Pay 다시 열기'],'取消付款':['Cancel payment','支払いをやめる','결제 취소'],'返回點餐清單':['Back to your order','注文リストへ戻る','주문 목록으로'],'返回菜單加點':['Order more','メニューに戻って追加する','메뉴로 돌아가 추가 주문'],'已送出':['Order sent','送信済み','전송됨'],'開始製作':['Preparing','調理開始','준비 시작'],'已付款':['Paid','支払い済み','결제 완료'],'櫃檯已接單':['Order received','注文を承りました','주문 접수'],'櫃檯已接單，製作中':['Order received, preparing','注文を承り、お作りしています','주문 접수, 준비 중'],
'合計':['Total','合計','합계'],'發票：{x}':['Receipt: {x}','レシート：{x}','영수증: {x}'],'付款狀態確認中，請稍候或洽櫃檯':['Still confirming. Please wait or ask our staff.','確認中です。しばらくお待ちいただくか、スタッフにお声がけください。','확인 중입니다. 잠시 기다리시거나 직원에게 문의해 주세요.'],'現金':['Cash','現金','현금'],'信用卡':['Card','カード','카드'],'測試模式':['Test mode','テストモード','테스트 모드'],'查看目前訂單':['View current order','現在の注文を見る','현재 주문 보기'],
'連線不穩定，請重試。':['Connection problem. Please try again.','通信が不安定です。もう一度お試しください。','연결이 불안정합니다. 다시 시도해 주세요.'],'系統忙碌中，請稍後再試':['The system is busy. Please try again shortly.','混み合っています。しばらくしてからお試しください。','시스템이 혼잡합니다. 잠시 후 다시 시도해 주세요.'],'付款已取消':['Payment cancelled','支払いをキャンセルしました','결제가 취소되었습니다'],'付款已取消或逾時，未扣款':['Payment cancelled or timed out. You were not charged.','キャンセルまたは時間切れです。請求はされていません。','취소되었거나 시간이 초과되었습니다. 청구되지 않았습니다.'],'付款未完成，未扣款':['Payment not completed. You were not charged.','支払いは完了していません。請求はされていません。','결제가 완료되지 않았습니다. 청구되지 않았습니다.'],'付款已逾時，未扣款':['Payment timed out. You were not charged.','時間切れです。請求はされていません。','시간이 초과되었습니다. 청구되지 않았습니다.'],
'此座位已有顧客使用，請重新選擇座位':['This seat has just been taken. Please choose again.','この席は使用中になりました。選び直してください。','다른 손님이 사용 중입니다. 다시 선택해 주세요.'],'應付金額已變動，請重新確認':['The amount has changed. Please check again.','お支払い金額が変わりました。ご確認ください。','결제 금액이 변경되었습니다. 다시 확인해 주세요.'],'請重新登入會員':['Please log in again.','もう一度ログインしてください。','다시 로그인해 주세요.'],'LINE Pay 暫停使用，請改為櫃檯付款':['LINE Pay is unavailable. Please pay at the counter.','LINE Pay は現在ご利用いただけません。カウンターでお支払いください。','LINE Pay를 사용할 수 없습니다. 카운터에서 결제해 주세요.'],'無法送出訂單，請至一樓櫃檯點餐':['We could not place your order. Please order at the counter on 1F.','注文を送信できませんでした。1階カウンターでご注文ください。','주문을 보내지 못했습니다. 1층 카운터에서 주문해 주세요.']
};
function t(k, o) { var i = { en: 0, ja: 1, ko: 2 }[lang], s = i == null ? k : (W[k] || [])[i] || k; return s.replace(/\{(\w)\}/g, function (m, x) { return o && o[x] != null ? o[x] : m; }); }
// 後端的說明是中文：查得到翻譯就用，外文版查不到的給一句通用的
function said(m) { return lang === 'zh' || W[m] ? t(m) : /未扣款/.test(m) ? t('付款未完成，未扣款') : t('無法送出訂單，請至一樓櫃檯點餐'); }

function $(i) { return document.getElementById(i); }
function D(n) { return '$' + Number(n || 0).toLocaleString('en-US'); }
function keep(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function kept(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function rnd(n) { return Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(n)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
function uid() { var h = rnd(16); return [h.slice(0, 8), h.slice(8, 12), '4' + h.slice(13, 16), 'a' + h.slice(17, 20), h.slice(20, 32)].join('-'); }
function token() { try { return localStorage.getItem('mt_member'); } catch (e) { return null; } }

// ---------- 狀態 ----------
var fresh = function () { return { v: 'where', cart: [], where: '', fl: '1F', seat: null, join: false, n: null, when: 0, tix: 0, use: 0, pay: 'line', inv: null, paper: true, don: false, msg: '', cur: null }; };
var S = fresh(), sv = null, svAt = 0, live = false, sh = null, busy = false, test = null, ords = [], cur = null, box, foot, shade, sheetEl, pollT = null;
function save() { keep(KEEP, { at: Date.now(), v: S.v === 'menu' || S.v === 'where' || S.v === 'cart' || S.v === 'pay' ? S.v : 'menu', cart: S.cart, where: S.where, fl: S.fl, seat: S.seat, join: S.join, n: S.n, when: S.when, tix: S.tix, use: S.use, pay: S.pay, inv: S.inv, paper: S.paper, don: S.don }); }
function off() { return !sv || !sv.open; }
function call(o) { return fetch(API, { method: 'POST', body: JSON.stringify(Object.assign({ test: test || undefined }, o)) }).then(function (r) { return r.json(); }); }
function refresh() { return call({ action: 'state', token: token() || undefined }).then(function (r) { if (r.error) throw r; sv = r; svAt = Date.now(); if (sv.member && S.inv == null && sv.member.carrier) { S.inv = sv.member.carrier; S.paper = false; } return r; }); }

// ---------- 菜單 ----------
var ITEMS = {};
function index() { ITEMS = {}; ((lastData || {}).categories || []).forEach(function (c) { (c.items || []).forEach(function (i) { ITEMS[i.id] = { i: i, c: c }; }); }); }
function bar(c) { return /酒/.test(c.name_zh + (c.notice || '')); }
function iname(i) { return pick(i, 'name', i.name_zh, i.name_en); }
function ln(l) { var x = ITEMS[l.item_id]; if (!x) return null; var v = x.i.variants.filter(function (y) { return y.id === l.variant_id; })[0]; if (!v) return null; var add = 0, on = []; (x.i.option_groups || []).forEach(function (g) { g.options.forEach(function (o) { if (l.options.indexOf(o.id) >= 0) { add += o.price_delta; on.push(o.name); } }); }); return { i: x.i, c: x.c, v: v, p: v.price + add, on: on, name: iname(x.i) + (v.name === '單一' ? '' : '　' + vName(v.name)) }; }
function qty(f) { return S.cart.reduce(function (a, l) { return a + (!f || f(ln(l)) ? l.qty : 0); }, 0); }
function sum() { return S.cart.reduce(function (a, l) { return a + ln(l).p * l.qty; }, 0); }
function prune() { S.cart = S.cart.filter(function (l) { var x = ln(l); if (!x) return !ITEMS || !Object.keys(ITEMS).length; if (x.i.sold_out || bar(x.c)) { S.msg = t('{x} 已售完，已自清單移除。', { x: x.name }); return false; } return true; }); }
function isDrink(x) { return !x.v.is_retail && !/甜|點心|食/.test(x.c.name_zh); }
function cups() { var a = [], ok = (sv && sv.coupon_items) || []; S.cart.forEach(function (l) { var x = ln(l); if (ok.indexOf(l.item_id) >= 0 && !x.v.is_retail && x.p > 0) for (var i = 0; i < l.qty; i++) a.push(Math.min(200, x.p)); }); return a.sort(function (a, b) { return b - a; }); }
function bill() { var m = sv && sv.member, c = cups(), n = m ? Math.min(S.tix, c.length, m.coupons) : 0, cut = c.slice(0, n).reduce(function (a, b) { return a + b; }, 0), due = sum() - cut, st = m ? Math.min(S.use, m.balance, due) : 0; return { t: n, max: m ? Math.min(c.length, m.coupons) : 0, cut: cut, due: due, st: st, rest: due - st }; }

// ---------- 時間（以伺服器的台灣時間為準） ----------
function mins(s) { var a = String(s).split(':'); return a[0] * 60 + +a[1]; }
function now() { return sv ? mins(sv.now) + Math.floor((Date.now() - svAt) / 6e4) : 0; }
function hm(m) { return Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2); }
function slots() { var a = [], last = mins(sv ? sv.pickup_last : '0:0'), m = Math.ceil((now() + GAP) / STEP) * STEP; for (; m <= last; m += STEP) a.push(m); return a; }
function late() { return S.where === 'out' && S.when && S.when < now() + GAP; }

// ---------- 座位 ----------
function floor(f) { var m = /^(\d)F$/.exec(f); return m ? t('{n} 樓', { n: m[1] }) : t(f); }
function mine() { return ords.filter(function (o) { return o.kind === 'in' && o.open && o.table_id === S.seat; })[0]; }   // 這支手機今天在這個座位點過
function ready() { return S.where === 'out' || (S.where === 'in' && S.seat && (mine() || (S.n != null && (S.n > 0 || S.join)))); }
function place() { return !ready() ? '' : S.where === 'out' ? t('外帶') + '・' + (S.when ? t('{t} 取餐', { t: hm(S.when) }) : t('儘快製作')) : floor(S.fl) + '・' + (mine() ? t('同桌加點') : t('{n} 人', { n: S.n })); }

// ---------- 發票 ----------
function ubnOk(v) { var s = v.split('').reduce(function (a, d, i) { var n = d * [1, 2, 1, 2, 1, 2, 4, 1][i]; return a + Math.floor(n / 10) + n % 10; }, 0); return s % 5 === 0 || (v[6] === '7' && (s + 1) % 5 === 0); }
function typ() { var v = S.inv || ''; return /^\/[0-9A-Z.+-]{7}$|^TP\d{14}$/.test(v) ? '載具' : /^\d{8}$/.test(v) && ubnOk(v) ? '統一編號' : /^\d{3,7}$/.test(v) ? '捐贈發票' : ''; }
function paper() { return S.paper || !S.inv; }
function picked() { return !paper() && (typ() !== '捐贈發票' || S.don) ? typ() : ''; }
function invOk() { return paper() || !!picked(); }
function invSay() {
  var p = picked(); if (paper()) return t('送餐時一併提供');
  if (p) return t({ 載具: '發票將存入載具，不列印紙本', 統一編號: '列印紙本，送餐時一併提供', 捐贈發票: '發票將捐贈，不列印紙本' }[p]);
  return t(typ() ? '如需捐贈，請按「捐贈發票」。統一編號為 8 位數字。' : /^\d{8}$/.test(S.inv) ? '統一編號不正確，請重新確認。' : '格式不正確。載具為 / 開頭共 8 碼，統一編號為 8 位數字，捐贈碼為 3 至 7 位數字。');
}
function invBox() { return (typ() ? '<button class="o-w' + (picked() ? '' : ' pl') + '" style="margin-top:10px" data-o="ity" aria-pressed="' + !!picked() + '">' + t(typ()) + '</button>' : '') + '<p class="mut" aria-live="polite" style="margin-top:8px">' + invSay() + '</p>'; }

// ---------- 畫面 ----------
var LOGO = '<div class="o-hd"><img src="assets/logo-cat.svg" alt=""><b>Mountaintown Coffee Roasters</b></div>';
function step(id, n, x) { return '<div class="o-st"><button class="pl" data-o="' + id + '" data-d="-1" aria-label="' + t('減少') + '">−</button><b>' + (n == null ? '--' : n) + '</b><button class="pl" data-o="' + id + '" data-d="1" aria-label="' + t('增加') + '">＋</button></div>'; }
function back(v, x) { return '<button class="o-bk" data-o="go" data-d="' + v + '">‹ ' + t('返回') + '</button><h2 class="o-t">' + t(x) + '</h2>'; }
function setFoot(l, r, a, d, dis) { foot.hidden = !l; foot.innerHTML = l ? '<button class="' + (r ? '' : 'c') + '" data-o="' + a + '" data-d="' + (d || '') + '"' + (dis || busy ? ' disabled' : '') + '><span>' + (busy ? t('處理中…') : l) + '</span>' + (r ? '<span>' + r + '</span>' : '') + '</button>' : ''; document.body.style.paddingBottom = l && S.v === 'menu' ? '84px' : ''; }
function useSay() { var b = bill(), m = sv.member; return S.use > Math.min(m.balance, b.due) ? (b.due < m.balance ? t('本次最多可折抵 {n} 點', { n: b.due }) : t('點數餘額為 {n} 點', { n: m.balance })) : b.st ? t('折抵後餘額 {n} 點', { n: (m.balance - b.st).toLocaleString('en-US') }) : t('不使用請留空白'); }
function place2() { return '<div class="o-box r"><span>' + (place() || t('尚未選擇座位或外帶')) + '</span><button class="o-bk u" data-o="go" data-d="where">' + t(place() ? '變更' : '選擇') + '</button></div>'; }
var V = {
  where: function () {
    var ok = ready();
    setFoot(S.where ? (ok ? t(S.cart.length ? '完成，返回點餐清單' : '開始點餐') : t(S.seat ? '請選擇人數' : '請選擇座位')) : '', '', 'go', S.cart.length ? 'cart' : 'menu', !ok);
    var h = '<div class="o-lg">' + [['zh', '中文'], ['en', 'EN'], ['ja', '日本語'], ['ko', '한국어']].map(function (l) { return '<button class="' + (l[0] === lang ? '' : 'pl') + '" data-o="lang" data-d="' + l[0] + '">' + l[1] + '</button>'; }).join('') + '</div>' + LOGO + (sv.test ? '<p class="o-test">' + t('測試模式') + '</p>' : '') + '<div class="o-two"><button class="' + (S.where === 'in' ? '' : 'pl') + '" data-o="w" data-d="in">' + t('內用') + '</button><button class="' + (S.where === 'out' ? '' : 'pl') + '" data-o="w" data-d="out">' + t('外帶') + '</button></div>';
    if (!S.where) h += '<button class="o-bk o-w u" data-o="go" data-d="menu">' + t('瀏覽菜單') + '</button>';
    if (late()) S.when = slots()[0] || 0;
    if (S.where === 'out') {
      var a = slots(), hh = Math.floor(S.when / 60);
      if (S.when) h += '<div class="o-box"><b>' + t('取餐時間') + '</b><div class="o-tm"><select id="oH" aria-label="' + t('時') + '">' + a.map(function (m) { return Math.floor(m / 60); }).filter(function (x, i, z) { return z.indexOf(x) === i; }).map(function (x) { return '<option value="' + x + '"' + (x === hh ? ' selected' : '') + '>' + x + ' ' + t('時') + '</option>'; }).join('') + '</select><select id="oM" aria-label="' + t('分') + '">' + a.filter(function (m) { return Math.floor(m / 60) === hh; }).map(function (m) { return '<option value="' + m + '"' + (m === S.when ? ' selected' : '') + '>' + ('0' + m % 60).slice(-2) + ' ' + t('分') + '</option>'; }).join('') + '</select></div><button class="pl o-w" data-o="asap">' + t('改為儘快製作') + '</button></div>';
      else if (a.length) h += '<button class="pl o-w" data-o="book">' + t('稍後取餐') + '</button>';
    }
    if (S.where === 'in') {
      var fs = sv.seats.map(function (s) { return s.floor; }).filter(function (x, i, z) { return z.indexOf(x) === i; }).sort(function (x, y) { return (x === '戶外') - (y === '戶外') || (x < y ? -1 : 1); });
      if (fs.indexOf(S.fl) < 0) S.fl = fs[0];
      h += '<p style="margin-bottom:8px">' + t('請選擇您的座位') + '</p><div class="o-fl">' + fs.map(function (f) { return '<button class="' + (f === S.fl ? '' : 'pl') + '" data-o="fl" data-d="' + esc(f) + '">' + floor(f) + '</button>'; }).join('') + '</div>';
      if (S.fl === '3F' && !(sv.member && sv.member.floor3)) h += '<div class="o-box"><b>' + t('三樓限儲值會員') + '</b><p class="mut" style="margin:4px 0 10px">' + t(sv.member ? '此會員尚無儲值紀錄，請選擇其他樓層。' : '登入會員後即可選擇三樓座位。') + '</p>' + (sv.member ? '' : '<button data-o="login">' + t('會員登入') + '</button>') + '</div>';
      else {
        var s = sv.seats.filter(function (x) { return x.floor === S.fl; }), xs = s.map(function (x) { return x.x; }), ys = s.map(function (x) { return x.y; }), x0 = Math.min.apply(0, xs), y0 = Math.min.apply(0, ys), w = Math.max(Math.max.apply(0, xs) - x0 + 150, 620), H = Math.max.apply(0, ys) - y0 + 150, pad = (w - (Math.max.apply(0, xs) - x0)) / 2;
        h += '<div class="o-map" style="aspect-ratio:' + w + '/' + H + '">' + s.map(function (x) { var on = S.seat === x.id; return '<button class="' + (on ? '' : x.busy ? 'busy' : 'free') + '" style="left:' + ((x.x - x0 + pad) / w * 100) + '%;top:' + ((x.y - y0 + 75) / H * 100) + '%" data-o="seat" data-d="' + x.id + '" aria-label="' + floor(S.fl) + ' ' + t(x.busy ? '使用中' : '空桌') + '" aria-pressed="' + on + '">' + (on ? t('已選擇') : x.busy ? t('使用中') : '') + '</button>'; }).join('') + '</div>';
      }
      if (S.seat) h += mine() ? '<div class="o-box"><b>' + t('同桌加點') + '</b><p class="mut">' + t('本次加點將併入此桌的訂單。') + '</p></div>' : '<div class="o-box"><div class="r"><b>' + t(S.join ? '新增用餐人數' : '用餐人數') + '</b>' + step('n', S.n) + '</div>' + (S.join ? '<p class="mut" style="margin-top:6px">' + t('若同行者已登記您的人數，請選擇 0。') + '</p>' : '') + '</div>';
    }
    return h;
  },
  cart: function () {
    prune(); var need = S.where === 'in' && S.n && S.cart.length && !mine() ? S.n - qty(isDrink) : 0;
    setFoot(S.cart.length ? t(place() ? '下一步：付款' : '下一步：選擇座位或外帶') : '', D(sum()), 'go', place() ? 'pay' : 'where');
    return back('menu', '點餐清單') + (S.msg ? '<p class="o-box warn" role="alert">' + esc(S.msg) + '</p>' : '') + (S.cart.map(function (l, i) { var x = ln(l); return '<div class="o-box"><div class="r"><b>' + esc(x.name) + '</b><b>' + D(x.p * l.qty) + '</b></div><div class="r"><span class="mut">' + esc(x.on.concat(l.quick.map(function (q) { return t(q); }), l.note || []).join('、')) + '</span>' + step('q' + i, l.qty) + '</div></div>'; }).join('') || '<p class="o-box">' + t('尚未加入品項。') + '</p>') +
      (need > 0 ? '<p class="o-box warn">' + t('低消為每人一杯飲品，{n} 位尚需加點 {m} 杯。', { n: S.n, m: need }) + '</p>' : '') + '<button class="pl o-w" data-o="go" data-d="menu">' + t('繼續加點') + '</button>';
  },
  pay: function () {
    var b = bill(), m = sv.member;
    return back('cart', '付款') + (S.msg ? '<p class="o-box warn" role="alert">' + esc(S.msg) + '</p>' : '') + place2() +
      (m ? '<div class="o-box"><b>' + t('會員：{x}', { x: esc(m.name || '') }) + '</b><div class="r o-pr"><span>' + t('優惠券') + '<br><small class="mut">' + t('可用 {n} 張', { n: m.coupons }) + (cups().length ? '' : t('，不適用於本次品項')) + '</small></span>' + (b.max ? step('tix', b.t) : '') + '</div><div class="o-pr"><div class="r"><span>' + t('儲值點數') + '</span><small class="mut">' + t('可用 {n} 點', { n: m.balance.toLocaleString('en-US') }) + '</small></div>' + (m.balance ? '<label for="oUse" class="mut">' + t('本次折抵點數（1 點折抵 1 元）') + '</label><div class="r" style="margin-top:4px"><input type="text" inputmode="numeric" id="oUse" maxlength="6" autocomplete="off" placeholder="0" value="' + (b.st || '') + '"><button data-o="all">' + t('全額折抵') + '</button></div><p class="mut" id="oUt" style="margin-top:6px">' + useSay() + '</p>' : '') + '</div></div>'
        : '<button class="pl o-w" style="margin-bottom:12px" data-o="login">' + t('會員登入，使用優惠券或儲值點數') + '</button>') + '<div id="oR">' + rest() + '</div>';
  },
  done: function () {
    var o = cur; if (!o) { setFoot(t('返回菜單加點'), '', 'more'); return LOGO + '<p class="o-box">' + t('處理中…') + '</p>'; }
    var w = o.status === 'line' || o.status === 'paying', un = o.status === 'desk', bad = o.status === 'cancel' || o.status === 'back', me = ords.filter(function (x) { return x.id === o.id; })[0] || {};
    setFoot(w ? '' : o.status === 'cancel' && S.cart.length ? t('返回點餐清單') : t('返回菜單加點'), '', o.status === 'cancel' && S.cart.length ? 'go' : 'more', 'cart');
    var ttl = { line: '等待 LINE Pay 付款', paying: '正在確認付款', desk: '請至一樓櫃檯付款', cancel: '訂單已取消', back: '訂單已退款', change: '店員正在調整您的訂單' }[o.status] || (o.kind === 'out' ? '外帶訂單已成立' : '餐點將送至您的座位');
    var sub = { line: t('付款完成後請返回此頁。'), paying: t('請稍候，勿重複付款。'), desk: t('請向店員出示單號'), cancel: o.message ? said(o.message) : '', back: t('款項將退回原付款方式') }[o.status];
    if (sub == null) sub = o.kind === 'out' ? (o.pickup ? t('{t} 取餐', { t: o.pickup }) : t('儘快製作')) : floor(o.floor || '');
    var L = un ? [['已送出', 1], ['櫃檯付款', 0], ['開始製作', 0]] : [['已付款', 1], [o.pickup ? '櫃檯已接單' : '櫃檯已接單，製作中', 1]], P = o.pays || {};
    var how = [P.linepay ? 'LINE Pay ' + D(P.linepay) : '', P.cash ? t('現金') + ' ' + D(P.cash) : '', P.card ? t('信用卡') + ' ' + D(P.card) : '', P.voucher ? t('優惠券') + ' ' + D(P.voucher) : '', P.stored_value ? t('儲值 {n} 點', { n: P.stored_value }) : ''].filter(Boolean).join('、');
    return LOGO + '<div class="o-box" style="text-align:center" aria-live="polite"><b style="font-size:20px">' + t(ttl) + '</b>' + (w || !o.no ? '' : '<p class="o-no">' + esc(o.no) + '</p>') + '<p class="mut">' + esc(sub) + '</p></div>' +
      (o.status === 'line' ? (me.url ? '<a class="o-btn" href="' + esc(me.url) + '">' + t('重新開啟 LINE Pay') + '</a>' : '') + '<button class="pl o-w" data-o="quit">' + t('取消付款') + '</button>' : '') +
      (w || bad || o.status === 'change' ? '' : '<div class="o-box"><ul class="o-steps">' + L.map(function (x) { return '<li class="' + (x[1] ? 'ok' : '') + '">' + t(x[0]) + '</li>'; }).join('') + '</ul></div>') +
      '<div class="o-box" style="margin-top:10px">' + (o.lines || []).map(function (l) { var x = ITEMS[l.item_id]; return '<div class="r"><span>' + esc(x ? iname(x.i) : l.name) + (l.variant === '單一' ? '' : ' ' + esc(vName(l.variant))) + ' × ' + l.qty + '</span><span>' + D(l.total) + '</span></div>'; }).join('') + '<div class="r o-pr"><b>' + t('合計') + '</b><b>' + D(o.sub) + '</b></div>' + (un && o.due !== o.sub ? '<div class="r"><span>' + t('櫃檯應付') + '</span><b>' + D(o.due) + '</b></div>' : '') + (how ? '<p class="mut">' + how + '</p>' : '') + (o.invoice && !bad ? '<p class="mut">' + t('發票：{x}', { x: t({ carrier: '載具', ubn: '統一編號', love: '捐贈發票', paper: '紙本發票' }[o.invoice]) }) + '</p>' : '') + '</div>';
  }
};
function rest() {
  var b = bill(); if (!sv.line) S.pay = 'desk'; var desk = S.pay === 'desk', need = b.rest > 0 && !desk;
  setFoot(t(!b.rest ? '確認扣款' : desk ? '送出訂單，至櫃檯付款' : '用 LINE Pay 付款'), b.rest ? D(b.rest) : '', 'send', '', need && !invOk());
  return (b.rest ? '<p style="margin:4px 0 8px"><b>' + (b.cut || b.st ? t('其餘 {m} 的付款方式', { m: D(b.rest) }) : t('付款方式')) + '</b></p>' + [['line', 'LINE Pay', '將開啟 LINE 進行付款'], ['desk', '櫃檯付款', '接受現金與信用卡，付款後開始製作']].filter(function (o) { return o[0] === 'desk' || sv.line; }).map(function (o) { return '<button class="o-opt' + (S.pay === o[0] ? ' on' : '') + '" data-o="p" data-d="' + o[0] + '" aria-pressed="' + (S.pay === o[0]) + '"><i></i><span><b>' + t(o[1]) + '</b><small class="mut">' + t(o[2]) + '</small></span></button>'; }).join('') : '') +
    (need ? '<div class="o-box"><div class="r"><b>' + t('發票') + '</b><button class="' + (paper() ? '' : 'pl') + '" id="oPap" data-o="paper" aria-pressed="' + paper() + '">' + t('紙本發票') + '</button></div><input type="text" id="oInv" style="margin-top:10px" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="' + t('請輸入載具 / 統一編號 / 捐贈碼') + '" placeholder="' + t('請輸入載具 / 統一編號 / 捐贈碼') + '" value="' + esc(S.inv || '') + '"><div id="oIb">' + invBox() + '</div></div>' : '<p class="o-box mut">' + t(b.rest ? '載具或統一編號請於櫃檯付款時提供。' : '儲值點數與優惠券折抵的金額已於儲值時開立發票，本次不再開立。') + '</p>') +
    '<div class="o-box"><div class="r"><span>' + t('小計') + '</span><span>' + D(sum()) + '</span></div>' + (b.cut ? '<div class="r"><span>' + t('優惠券 {n} 張', { n: b.t }) + '</span><span>−' + D(b.cut) + '</span></div>' : '') + (b.st ? '<div class="r"><span>' + t('儲值 {n} 點', { n: b.st }) + '</span><span>−' + D(b.st) + '</span></div>' : '') + '<div class="r o-sum"><span>' + t(desk && b.rest ? '櫃檯應付' : '應付金額') + '</span><span>' + D(b.rest) + '</span></div></div>';
}
// 菜單頁：在原本的菜單上加「＋」、座位列、下方的清單按鈕
function menuBar() {
  var el = $('oBar'); if (!el) { el = document.createElement('div'); el.id = 'oBar'; $('nav').parentNode.insertBefore(el, $('nav')); }
  var w = sv.why, act = ords.filter(function (o) { return ['line', 'paying', 'desk', 'paid', 'change'].indexOf(o.status) >= 0; })[0];
  el.innerHTML = (sv.test ? '<p class="o-test">' + t('測試模式') + '</p>' : '') + (sv.open ? place2() : '<div class="o-box"><b>' + t(w === 'hours' ? '目前非手機點餐時間' : '請至一樓櫃檯點餐') + '</b><p class="mut">' + (w === 'hours' ? t('手機點餐時間為 {a} 至 {b}。您仍可瀏覽菜單。', { a: sv.from, b: sv.to }) : t('手機點餐服務暫停中。您仍可瀏覽菜單。')) + '</p></div>') + (act ? '<button class="pl o-w o-now" data-o="see" data-d="' + act.id + '">' + t('查看目前訂單') + (act.no ? '　' + esc(act.no) : '') + '</button>' : '');
  [].forEach.call(document.querySelectorAll('#menu article[data-i]'), function (a) {
    var x = ITEMS[a.getAttribute('data-i')], can = x && sv.open && !x.i.sold_out && !bar(x.c); a.classList.toggle('o-can', !!can);
    if (can) { a.setAttribute('role', 'button'); a.tabIndex = 0; a.setAttribute('data-o', 'item'); a.setAttribute('data-d', x.i.id); } else { a.removeAttribute('role'); a.removeAttribute('tabindex'); a.removeAttribute('data-o'); }
    var tag = a.querySelector('.o-tag'), need = x && bar(x.c) && !x.i.sold_out; if (need && !tag) a.querySelector('.top').insertAdjacentHTML('beforeend', '<span class="o-tag"></span>'); if (need) a.querySelector('.o-tag').textContent = t('限櫃檯點購');
  });
  setFoot(S.cart.length && sv.open ? t('查看點餐清單（{n}）', { n: qty() }) : '', D(sum()), 'go', 'cart');
}
function draw(top) {
  if (!live) return; index(); prune();
  if (S.v !== 'done' && S.v !== 'menu' && off()) S.v = 'menu';
  var menu = S.v === 'menu'; box.hidden = menu; document.documentElement.classList.toggle('o-lock', !menu);
  if (menu) { box.innerHTML = ''; menuBar(); } else { var y = box.scrollTop; box.innerHTML = '<div class="o-in">' + V[S.v]() + '</div>'; box.scrollTop = top ? 0 : y; }
  if (S.v !== 'done') save(); poll();
}
function sheet(h) { shade.hidden = !h; sheetEl.innerHTML = h || ''; if (h) { var b = sheetEl.querySelector('button'); if (b) b.focus({ preventScroll: true }); } }
function itemSheet() {
  var x = ITEMS[sh.id], v = x.i.variants[sh.k], desc = lang === 'zh' ? x.i.desc_zh : pick(x.i, 'desc', '', x.i.desc_en), dr = isDrink({ v: v, c: x.c }), p = v.price;
  var gs = (x.i.option_groups || []).filter(function (g) { return !g.show_when_variant || g.show_when_variant === v.name; }), miss = false;
  var gh = gs.map(function (g) { var one = g.select_type === 'single', n = g.options.filter(function (o) { return sh.op.indexOf(o.id) >= 0; }); n.forEach(function (o) { p += o.price_delta; }); if (g.required && !n.length) miss = true; return '<p><b>' + esc(g.name) + '</b></p><div class="o-ch">' + g.options.map(function (o) { var on = sh.op.indexOf(o.id) >= 0; return '<button class="' + (on ? '' : 'pl') + '" data-o="op" data-d="' + g.id + ' ' + o.id + '" aria-pressed="' + on + '"' + (o.sold_out ? ' disabled' : '') + '>' + esc(o.name) + (o.price_delta ? ' +' + o.price_delta : '') + '</button>'; }).join('') + '</div>'; }).join('');
  sheet('<h2>' + esc(iname(x.i)) + '</h2>' + (desc ? '<p class="mut">' + esc(String(desc).replace(/\s*\/\s*/g, '・')) + '</p>' : '') + (x.i.variants.length > 1 || v.name !== '單一' ? '<div class="o-ch">' + x.i.variants.map(function (s, k) { return '<button class="' + (k === sh.k ? '' : 'pl') + '" data-o="k" data-d="' + k + '" aria-pressed="' + (k === sh.k) + '">' + esc(vName(s.name)) + '　' + s.price + '</button>'; }).join('') + '</div>' : '<br>') + gh +
    (dr ? '<div class="o-ch">' + (v.name === '冰' ? ['少冰', '加冰', '加糖'] : ['加糖']).map(function (o) { var on = sh.o.indexOf(o) >= 0; return '<button class="' + (on ? '' : 'pl') + '" data-o="o" data-d="' + o + '" aria-pressed="' + on + '">' + t(o) + '</button>'; }).join('') + '</div>' : '') +
    '<label for="oNote">' + t('備註') + '</label><input type="text" id="oNote" maxlength="40" value="' + esc(sh.note) + '"><div class="r" style="margin:14px 0"><span>' + t('數量') + '</span>' + step('sq', sh.qty) + '</div><button class="o-w" data-o="put"' + (miss ? ' disabled' : '') + '>' + t('加入清單') + '　' + D(p * sh.qty) + '</button><button class="o-bk o-w" style="margin-top:6px" data-o="shut">' + t('取消') + '</button>');
}
function lateSheet() { sheet('<h2>' + t('取餐時間過近') + '</h2><p style="margin-bottom:16px">' + t('您選擇的 {t} 距離現在已不足 {n} 分鐘，請重新選擇。', { t: hm(S.when), n: GAP }) + '</p><button class="o-w" data-o="asap">' + t('改為儘快製作') + '</button>' + (slots().length ? '<button class="pl o-w" style="margin-top:10px" data-o="book">' + t('重新選擇時間') + '</button>' : '')); }

// ---------- 送出、付款結果 ----------
function got(id, key, o, url) {
  var a = ords.filter(function (x) { return x.id === id; })[0]; if (!a) { a = { id: id, key: key }; ords.unshift(a); ords = ords.slice(0, 12); }
  a.at = Date.parse(o.at) || Date.now(); a.kind = o.kind; a.table_id = o.table_id; a.open = o.open; a.status = o.status; a.no = o.no; if (url) a.url = url; if (o.status !== 'line') delete a.url;
  keep(MINE, ords); if (S.cur === id) {
    var was = cur && cur.status; cur = Object.assign({ id: id }, o);
    if ((o.status === 'paid' || o.status === 'desk') && was !== o.status && S.sent === id) { S.cart = []; S.tix = 0; S.use = 0; S.msg = ''; S.sent = null; S.join = false; S.when = 0; save(); refresh().catch(function () {}); }
  }
}
function send() {
  if (busy) return; if (off()) { S.v = 'menu'; return draw(true); } if (late()) return lateSheet();
  var b = bill(), p = picked(), id = uid(), key = rnd(24), mn = mine(), desk = S.pay === 'desk'; busy = true; S.msg = ''; draw();
  var stop = function (m, v) { busy = false; S.msg = m; S.v = v || 'pay'; return refresh().catch(function () {}).then(function () { return window.load ? load() : null; }).then(function () { draw(true); }); };
  var show = function (r) {
    busy = false; if (!r.order) return stop(t('連線不穩定，請重試。')); S.cur = S.sent = id; cur = null; got(id, key, r.order, r.url); S.v = 'done';
    if (r.url) { save(); draw(true); location.href = r.url; } else draw(true);
  };
  call({ action: 'send', id: id, key: key, token: sv.member ? token() : undefined, kind: S.where, table_id: S.seat, guests: S.where === 'in' && !mn ? S.n : 0, join: S.join, prev_id: mn ? mn.id : undefined, prev_key: mn ? mn.key : undefined, pickup: S.where === 'out' && S.when ? ('0' + hm(S.when)).slice(-5) : null,
    method: b.rest ? S.pay : 'free', tix: b.t, use: b.st, expect: b.rest, invoice: b.rest && !desk && p ? { type: { 載具: 'carrier', 統一編號: 'ubn', 捐贈發票: 'love' }[p], value: S.inv } : null,
    lines: S.cart.map(function (l) { return { uid: uid(), item_id: l.item_id, variant_id: l.variant_id, options: l.options, quick: l.quick, note: l.note, qty: l.qty }; }) })
  .then(function (r) { if (!r.error) return show(r); return stop(said(r.error), /座位|三樓/.test(r.error) ? 'where' : /售完|下架/.test(r.error) ? 'cart' : /取餐時間/.test(r.error) ? 'where' : 'pay'); })
  .catch(function () {   // 沒收到回覆：先查有沒有送到，避免重複送單
    return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return call({ action: 'status', id: id, key: key }); }).then(function (r) {
      if (r.order && r.order.status === 'line') return call({ action: 'quit', id: id, key: key }).then(function () { return stop(t('連線不穩定，請重試。')); });
      return show(r);
    }).catch(function () { return stop(t('連線不穩定，請重試。')); });
  });
}
function check(id, key) { return call({ action: 'status', id: id, key: key }).then(function (r) { if (r.error) throw r; if (!r.order) { ords = ords.filter(function (x) { return x.id !== id; }); keep(MINE, ords); return; } got(id, key, r.order); }); }
function poll() {
  clearTimeout(pollT); if (S.v !== 'done' || !S.cur) return;
  var o = ords.filter(function (x) { return x.id === S.cur; })[0]; if (!o || (cur && (cur.status === 'cancel' || cur.status === 'back'))) return;
  pollT = setTimeout(function () { if (document.hidden) return poll(); var was = JSON.stringify(cur); check(o.id, o.key).catch(function () {}).then(function () { if (S.v === 'done' && JSON.stringify(cur) !== was) draw(); else poll(); }); }, !cur ? 300 : cur.status === 'line' || cur.status === 'paying' ? 3000 : cur.status === 'paid' ? 20000 : 6000);
}

// ---------- 按鈕 ----------
var A = {
  go: function (d) { if (d === 'pay' && late()) return lateSheet(); S.msg = ''; S.v = d; if (d === 'where' || d === 'pay') refresh().then(function () { if (S.v === d && !busy) draw(); }).catch(function () {}); draw(true); },
  item: function (d) { if (off()) return; sh = { id: d, k: 0, qty: 1, o: [], op: [], note: '' }; itemSheet(); }, k: function (d) { sh.k = +d; sh.o = []; sh.op = []; itemSheet(); },
  o: function (d) { var i = sh.o.indexOf(d); if (i >= 0) sh.o.splice(i, 1); else sh.o = sh.o.filter(function (x) { return x === '加糖' || d === '加糖'; }).concat(d); itemSheet(); },
  op: function (d) { var a = d.split(' '), g = ITEMS[sh.id].i.option_groups.filter(function (x) { return x.id === a[0]; })[0], i = sh.op.indexOf(a[1]); if (i >= 0) sh.op.splice(i, 1); else { var on = g.options.filter(function (o) { return sh.op.indexOf(o.id) >= 0; }); if (g.select_type === 'single') on.forEach(function (o) { sh.op.splice(sh.op.indexOf(o.id), 1); }); else if (g.max_select && on.length >= g.max_select) return; sh.op.push(a[1]); } itemSheet(); },
  sq: function (d) { sh.qty = Math.max(1, Math.min(20, sh.qty + +d)); itemSheet(); },
  put: function () { var l = { item_id: sh.id, variant_id: ITEMS[sh.id].i.variants[sh.k].id, options: sh.op.slice().sort(), quick: sh.o.slice().sort(), note: sh.note.trim(), qty: sh.qty }, k = function (x) { return JSON.stringify([x.variant_id, x.options, x.quick, x.note]); }, f = S.cart.filter(function (x) { return k(x) === k(l); })[0]; if (f) f.qty = Math.min(20, f.qty + l.qty); else if (S.cart.length < 30) S.cart.push(l); sheet(); draw(); },
  lang: function (d) { setLang(d); draw(); }, shut: function () { sheet(); }, w: function (d) { S.where = d; draw(); }, book: function () { sheet(); S.when = slots()[0]; S.v = 'where'; draw(true); }, asap: function () { sheet(); S.when = 0; draw(); },
  fl: function (d) { if (S.fl !== d) { S.fl = d; S.seat = null; S.join = false; S.n = null; } draw(); },
  seat: function (d) { var s = sv.seats.filter(function (x) { return x.id === d; })[0], old = S.seat; S.seat = d; if (s.busy && !mine()) { S.seat = old; return sheet('<h2>' + t('此座位使用中') + '</h2><p style="margin-bottom:16px">' + t('請問您與此桌為同行顧客嗎？') + '</p><button class="o-w" data-o="same" data-d="' + d + '">' + t('是，加入此桌') + '</button><button class="pl o-w" style="margin-top:10px" data-o="shut">' + t('否，重新選擇座位') + '</button>'); } if (S.join) S.n = null; S.join = false; draw(); },
  same: function (d) { sheet(); S.seat = d; S.join = true; S.n = null; draw(); }, n: function (d) { S.n = S.n == null ? (+d < 0 ? (S.join ? 0 : 1) : 1) : Math.max(S.join ? 0 : 1, Math.min(12, S.n + +d)); draw(); },
  tix: function (d) { var b = bill(); S.tix = Math.max(0, Math.min(b.max, b.t + +d)); draw(); }, all: function () { S.use = 0; S.use = Math.min(sv.member.balance, bill().due); draw(); },
  login: function () { save(); location.href = 'member.html'; }, p: function (d) { S.pay = d; draw(); }, paper: function () { S.paper = true; S.don = false; draw(); }, ity: function () { S.paper = false; S.don = true; draw(); }, send: send,
  see: function (d) { S.cur = d; cur = null; S.v = 'done'; draw(true); }, quit: function () { var o = ords.filter(function (x) { return x.id === S.cur; })[0]; if (busy || !o) return; busy = true; call({ action: 'quit', id: o.id, key: o.key }).then(function (r) { busy = false; if (r.order) got(o.id, o.key, r.order); draw(true); }).catch(function () { busy = false; draw(); }); },
  more: function () { var o = cur; S.v = 'menu'; if (o && o.kind === 'in' && o.open) { S.where = 'in'; S.fl = o.floor || S.fl; S.seat = o.table_id; S.join = false; } S.sent = null; refresh().then(function () { draw(); }).catch(function () {}); draw(true); }
};
document.addEventListener('click', function (e) {
  if (!live) return; var b = e.target.closest('[data-o]'); if (!b) { if (e.target === shade) sheet(); return; }
  var a = b.getAttribute('data-o'), d = b.getAttribute('data-d'), q = /^q(\d+)$/.exec(a);
  if (q) { var l = S.cart[+q[1]]; l.qty = Math.min(20, l.qty + +d); if (l.qty < 1) S.cart.splice(+q[1], 1); S.msg = ''; draw(); } else A[a](d);
});
document.addEventListener('keydown', function (e) { if (!live) return; if (e.key === 'Escape') sheet(); if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('article[data-o]')) { e.preventDefault(); A.item(e.target.getAttribute('data-d')); } });
document.addEventListener('input', function (e) {
  if (e.target.id === 'oNote') sh.note = e.target.value;
  if (e.target.id === 'oUse') { e.target.value = e.target.value.replace(/\D/g, ''); S.use = +e.target.value; $('oUt').textContent = useSay(); $('oR').innerHTML = rest(); save(); }
  if (e.target.id === 'oInv') { S.inv = e.target.value.trim().toUpperCase(); S.paper = !S.inv; S.don = false; $('oIb').innerHTML = invBox(); $('oPap').className = paper() ? '' : 'pl'; $('oPap').setAttribute('aria-pressed', paper()); foot.firstChild.disabled = !invOk(); save(); }
});
document.addEventListener('change', function (e) { var v = +e.target.value; if (e.target.id === 'oH') { var a = slots().filter(function (m) { return Math.floor(m / 60) === v; }); S.when = a.filter(function (m) { return m % 60 === S.when % 60; })[0] || a[0] || slots()[0] || 0; draw(); } if (e.target.id === 'oM') { S.when = v; save(); } });

// ---------- 開始 ----------
var CSS = '.o-lock{overflow:hidden}#oBox,#oFoot,#oShade,#oBar{font:16px/1.6 inherit;font-family:inherit;color:var(--ink);--c:#F6EEE4;--ln:rgba(142,69,38,.35)}#oBox [hidden]{display:none}#oBox *,#oShade *,#oBar *,#oFoot *{box-sizing:border-box;min-width:0}' +
'#oBox{position:fixed;inset:0;z-index:20;overflow-y:auto;background:#B2947D url(assets/wall.webp) 0 0/512px;overscroll-behavior:contain}.o-in{max-width:520px;margin:auto;padding:20px 16px 110px}#oBox h2,#oBox p,#oBox h3,#oShade h2,#oShade p,#oBar p{margin:0}#oBox,#oShade,#oBar{font-size:16px;line-height:1.6}' +
'#oFoot{position:fixed;left:0;right:0;bottom:0;z-index:21;background:var(--c);border-top:1px solid var(--ln);padding:12px 16px calc(12px + env(safe-area-inset-bottom))}#oFoot button{max-width:488px;width:100%;margin:auto;min-height:52px;display:flex;justify-content:space-between;align-items:center;font-size:17px}#oFoot button.c{justify-content:center}#oFoot[hidden],#oBox[hidden],#oShade[hidden]{display:none}' +
'#oBox button,#oShade button,#oBar button,#oFoot button,.o-btn{font-family:inherit;font-size:16px;cursor:pointer;min-height:44px;border-radius:4px;border:1px solid var(--rust);background:var(--rust);color:#F6EEE4;font-weight:600;padding:8px 16px}#oBox .pl,#oShade .pl,#oBar .pl{background:var(--c);color:var(--ink);border-color:#8A7361;font-weight:400}#oBox button:disabled,#oShade button:disabled,#oFoot button:disabled{opacity:.5}.o-btn{display:flex;align-items:center;justify-content:center;text-decoration:none;margin-bottom:10px;min-height:50px}' +
'#oBox :focus-visible,#oShade :focus-visible,#oFoot :focus-visible,article:focus-visible{outline:3px solid #5E2A12;outline-offset:2px}.o-w{width:100%}#oBox .o-bk,#oShade .o-bk,#oBar .o-bk{background:none;border:0;color:var(--ink);padding:0 8px 0 0;font-weight:400}#oBox .o-bk.u,#oBar .o-bk.u{padding:0;text-decoration:underline;text-underline-offset:4px}' +
'.o-hd{display:grid;justify-items:center;gap:2px;margin-bottom:16px}.o-hd img{width:76px;height:76px}.o-hd b{font:700 14px "Cormorant Garamond",serif;letter-spacing:.14em}.o-t{font-size:23px;line-height:1.3;padding:2px 0 14px;font-weight:700}.o-box{background:var(--c);padding:14px 16px;margin-bottom:10px;border-radius:2px;display:block}#oBox p.o-box{margin-bottom:10px}#oBar .r,#oBox .r,#oShade .r{display:flex;justify-content:space-between;align-items:center;gap:12px}#oBar .r>:last-child,#oBox .r>:last-child,#oShade .r>:last-child{flex:none}' +
'#oBox .mut,#oShade .mut,#oBar .mut{color:#4A3B30;font-size:14px;line-height:1.6}#oBox .warn{color:#8A1F11;font-weight:600;font-size:15px}.o-pr{border-top:1px solid var(--ln);margin-top:10px;padding-top:10px}.o-sum{font-size:20px;font-weight:700}.o-test{text-align:center;font-size:14px;font-weight:600;color:#F6EEE4;background:#5E2A12;padding:4px;margin:0 0 10px!important}' +
'.o-st{display:flex;align-items:center;gap:6px}#oBox .o-st button,#oShade .o-st button{width:44px;padding:0;font-size:20px}.o-st b{min-width:34px;text-align:center;font-size:18px}.o-ch{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 14px}.o-ch button{flex:1 1 auto}.o-two,.o-tm{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 12px}.o-tm{margin-top:10px}#oBox .o-two button{min-height:64px;font-size:18px}.o-fl{display:flex;gap:6px;margin-bottom:10px}#oBox .o-fl button{flex:1;padding:4px;font-size:15px}' +
'.o-map{position:relative;background:var(--c);margin-bottom:10px;max-height:60vh;width:100%}#oBox .o-map button{position:absolute;transform:translate(-50%,-50%);width:52px;height:52px;padding:0;font-size:12px;line-height:1.2;border-radius:6px}#oBox .o-map .free{background:#fff;color:var(--ink);border-color:#8A7361}#oBox .o-map .busy{background:#CDBDAE;color:#4A3B30;border:1px dashed #6E5544;font-weight:400}' +
'#oBox .o-opt{width:100%;display:flex;gap:12px;align-items:center;text-align:left;background:var(--c);color:var(--ink);border:1px solid #B9A493;margin-bottom:8px;padding:12px 14px;font-weight:400}.o-opt i{flex:none;width:20px;height:20px;border-radius:50%;border:2px solid #8A7361}#oBox .o-opt.on{border:2px solid var(--rust)}.o-opt.on i{border:6px solid var(--rust)}.o-opt span{flex:1}.o-opt b,.o-opt small{display:block}' +
'.o-lg{display:flex;justify-content:flex-end;gap:6px;margin-bottom:8px}#oBox .o-lg button{padding:4px 12px;font-size:13px}#oInv:not(:placeholder-shown){text-transform:uppercase}#oBox input,#oShade input,#oBox select{font-family:inherit;width:100%;min-height:48px;font-size:16px;padding:6px 12px;border:1px solid #6E5544;border-radius:4px;background:#fff;color:var(--ink)}#oShade{position:fixed;inset:0;background:rgba(26,18,14,.6);display:flex;align-items:flex-end;justify-content:center;z-index:30}#oSheet{background:var(--c);width:100%;max-width:520px;max-height:92%;overflow:auto;padding:20px 18px calc(20px + env(safe-area-inset-bottom))}#oSheet h2{font-size:21px;line-height:1.4;margin-bottom:4px}' +
'.o-no{font:700 76px/1 "Cormorant Garamond",serif;color:var(--rust);padding:6px 0}.o-steps{list-style:none;padding:0;margin:0}.o-steps li{padding:8px 0 8px 30px;position:relative;color:#6B5849}.o-steps li::before{content:"";position:absolute;left:4px;top:15px;width:12px;height:12px;border-radius:50%;border:2px solid #8A7361}.o-steps .ok{color:var(--ink);font-weight:600}.o-steps .ok::before{background:var(--rust);border-color:var(--rust)}' +
'#oBar{padding:0 20px 14px}#oBar .o-now{background:var(--c)}article.o-can{cursor:pointer}article.o-can .price::after{content:"＋";font-family:inherit;font-weight:700;margin-left:16px;color:var(--rust)}.o-tag{font-size:12px;color:var(--rust);border:1px solid var(--rust);padding:1px 8px;border-radius:2px}';
function el(id, p) { var e = document.createElement('div'); e.id = id; e.hidden = true; (p || document.body).appendChild(e); return e; }
function begin() {
  if (live) return; live = true; var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  box = el('oBox'); foot = el('oFoot'); shade = el('oShade'); sheetEl = document.createElement('div'); sheetEl.id = 'oSheet'; sheetEl.setAttribute('role', 'dialog'); sheetEl.setAttribute('aria-modal', 'true'); shade.appendChild(sheetEl);
  setInterval(function () { if (document.hidden || busy) return; refresh().then(function () { if (!busy && S.v !== 'pay' && S.v !== 'done' && shade.hidden) draw(); }).catch(function () {}); }, 30000);
}
var Q = new URLSearchParams(location.search), H = /^#test=([\w.-]+)$/.exec(location.hash), ret = null;
if (H) { try { sessionStorage.setItem('mt_order_test', H[1]); } catch (e) {} test = H[1]; } else try { test = sessionStorage.getItem('mt_order_test'); } catch (e) {}
ords = (kept(MINE) || []).filter(function (o) { return o && o.at > Date.now() - 12 * 36e5; });
['paid', 'quit'].forEach(function (k) { if (/^[0-9a-f-]{36}$/.test(Q.get(k) || '') && Q.get('k')) ret = { id: Q.get(k), key: Q.get('k'), quit: k === 'quit' }; });
if (ret || H) history.replaceState(null, '', location.pathname);
(function () { var o = kept(KEEP); if (o && o.at > Date.now() - 3 * 36e5) Object.assign(S, o); })();
// index.html 每次更新菜單、換語言時會叫這裡
window.MTOrder = function () {
  if (live) return draw();
  if (!lastData || (!ret && !test && (lastData.settings || {}).phone_order_open !== 'on')) return;
  if (MTOrder.wait) return; MTOrder.wait = true;
  if (ret) {   // 從 LINE Pay 回來
    S.cur = S.sent = ret.id; S.v = 'done'; var r = ret; ret = null;
    if (!ords.some(function (o) { return o.id === r.id; })) ords.unshift({ id: r.id, key: r.key, at: Date.now() });
    (r.quit ? call({ action: 'quit', id: r.id, key: r.key }) : Promise.resolve()).catch(function () {}).then(refresh).catch(function () { sv = sv || { open: false, why: 'offline', seats: [] }; svAt = Date.now(); }).then(function () { return check(r.id, r.key).catch(function () {}); }).then(function () { begin(); draw(true); });
    return;
  }
  refresh().then(function (s) { if (s.why === 'off') { test = null; MTOrder.wait = false; return; } var o = ords.filter(function (x) { return x.status === 'line' || x.status === 'paying'; })[0]; if (o) { S.cur = S.sent = o.id; S.v = 'done'; } begin(); draw(true); }).catch(function () { MTOrder.wait = false; });   // 有還沒付完的單，先看那張
};
window.addEventListener('pageshow', function (e) { if (e.persisted && live) { busy = false; draw(); } });
if (window.lastData) MTOrder();
})();
