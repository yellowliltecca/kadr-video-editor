(() => {
  const el = id => document.getElementById(id);
  const dialog = el("tgDialog");
  const items = [];
  let sdk, client, user, auth, operation = false, current, sent, passwordReply;
  const status = text => { el("tgStatus").textContent = text; };
  function render() {
    el("tgAccount").textContent = user ? "Аккаунт: " + user.displayName : "Аккаунт не подключён.";
    el("tgLogin").hidden = !!(user || auth);
    el("tgLogout").hidden = !user;
    el("tgLogout").disabled = operation;
    el("tgCircle").hidden = current?.mode !== "circle";
    el("tgSend").disabled = !user || operation || sent === current;
    el("tgPack").hidden = current?.mode !== "sticker" && !items.length;
    el("tgAdd").disabled = operation || current?.mode !== "sticker" || items.includes(current) || items.length >= 50;
    el("tgCreate").hidden = !items.length;
    el("tgPublish").disabled = operation || !user;
    el("tgClose").disabled = operation;
    el("tgItems").replaceChildren(...items.map((item, i) => {
      const row = document.createElement("div"), label = document.createElement("label");
      label.textContent = "Стикер " + (i + 1);
      const emoji = document.createElement("input");
      emoji.value = item.emoji; emoji.maxLength = 16; emoji.disabled = operation;
      emoji.setAttribute("aria-label", "Эмодзи стикера " + (i+1));
      emoji.oninput = () => { item.emoji = emoji.value.trim(); };
      const remove = document.createElement("button");
      remove.type = "button"; remove.textContent = "Убрать"; remove.className = "secondary"; remove.disabled = operation;
      remove.onclick = () => {items.splice(i,1);render();};
      row.append(label,emoji,remove);return row;
    }));
  }
  function explain(error) {
    const code = error.text || error.message || "";
    if (/SHORT_NAME_OCCUPIED/.test(code)) return "Этот адрес занят. Выберите другой адрес набора.";
    if (/API_ID_INVALID|API_ID_PUBLISHED_FLOOD/i.test(code)) return "Telegram отклонил API ID или hash приложения.";
    if (/FLOOD_WAIT/i.test(code)) return "Telegram ограничил частоту запросов. Повторите позже.";
    if (/STICKER|DOCUMENT_INVALID|MEDIA_INVALID/i.test(code)) return "Telegram отклонил файл или параметры набора: " + code;
    return "Операция не завершена. " + code.slice(0,160);
  }
  function open(){render();dialog.showModal();}
  el("tgOpen").onclick = el("tgResult").onclick = open;
  el("tgClose").onclick = () => dialog.close();
  dialog.addEventListener("cancel", e => { if(operation)e.preventDefault(); });
  dialog.addEventListener("close", () => {auth?.abort();el("tgPassword").value="";});
  window.addEventListener("kadr-result", ({detail})=>{
    current={...detail, file:new File([detail.blob],detail.mode==="circle"?"circle.mp4":"sticker.webm",{type:detail.mode==="circle"?"video/mp4":"video/webm"}),emoji:"🙂"};
    sent=null;status("");render();
  });
  window.addEventListener("kadr-clear",()=>{current=null;sent=null;render();});
  el("tgLogin").onsubmit=async e=>{
    e.preventDefault();if(auth || user)return;
    const controller=new AbortController();auth=controller;
    render();status("Подключаемся к Telegram…");
    let connection;
    try {
      sdk=await import("./client.js");
      controller.signal.throwIfAborted();
      connection=sdk.createClient(Number(el("tgId").value),el("tgHash").value.trim());
      user=await connection.signInQr({
        abortSignal:controller.signal,
        onUrlUpdated:url=>{if(controller.signal.aborted)return;el("tgQr").hidden=false;sdk.drawQR(el("tgCode"),url);status("Подтвердите вход в приложении Telegram.");},
        onQrScanned:()=>{el("tgQr").hidden=true;status("Завершаем вход…");},
        password:()=>new Promise((resolve,reject)=>{
          el("tgQr").hidden=true;el("tgTwoFa").hidden=false;el("tgPassword").focus();
          passwordReply=resolve;
          controller.signal.addEventListener("abort",()=>reject(controller.signal.reason),{once:true});
        }),
        invalidPasswordCallback:()=>status("Неверный пароль. Попробуйте ещё раз.")
      });
      client=connection;el("tgHash").value="";status("Вход выполнен.");
    } catch(error) {
      if(connection)await connection.destroy().catch(()=>{});
      status(controller.signal.aborted?"Вход отменён.":explain(error));
    } finally {auth=null;passwordReply=null;el("tgQr").hidden=true;el("tgTwoFa").hidden=true;render();}
  };
  el("tgTwoFa").onsubmit=e=>{e.preventDefault();const password=el("tgPassword").value;el("tgPassword").value="";el("tgTwoFa").hidden=true;passwordReply?.(password);};
  async function perform(action) {
    if(!user || operation)return;
    operation=true;render();
    try {await action();}catch(e){status(explain(e));}finally{operation=false;render();}
  }
  el("tgLogout").onclick=()=>perform(async()=>{
    await client.logOut();await client.destroy();user=client=null;status("Вы вышли из Telegram.");
  });
  el("tgSend").onclick=()=>perform(async()=>{
    const item=current;if(!item||item.mode!=="circle"||sent===item)return;
    status("Отправляем кружок…");
    await sdk.sendCircle(client,item.file,item.duration);
    sent=item;status("Кружок отправлен в Избранное.");
  });
  el("tgAdd").onclick=()=>{if(current?.mode==="sticker"&&!items.includes(current)){items.push(current);el("tgPackLink").hidden=true;render();}};
  el("tgCreate").onsubmit=e=>{e.preventDefault();perform(async()=>{
    const title=el("tgPackName").value.trim(), slug=el("tgSlug").value.trim();
    if(!title||!items.length||items.some(x=>!/(\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3)/u.test(x.emoji)))throw Error("Введите название и эмодзи для каждого стикера.");
    status("Загружаем стикеры и создаём набор…");
    const pack=await sdk.createPack(client,title,slug,items);
    const link=el("tgPackLink");link.href="https://t.me/addstickers/"+encodeURIComponent(pack.shortName);link.hidden=false;
    items.length=0;status("Стикерпак создан.");
  });};
  render();
})();
