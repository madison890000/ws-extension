// 原版WhatsUp的AbreConversaCom函数（格式化后）
window.AbreConversaCom = async function(f) {
    // 确保电话号码格式正确
    if (f.indexOf("c.us") < 0 && f.indexOf("g.us") < 0) {
        f += "@c.us";
    }
    
    // 检查聊天是否已存在
    var chat = WUPE.chat.chat().get(f);
    if (chat) {
        // 如果聊天已存在，直接打开
        WUPE.chat.abrirChat(chat);
    } else {
        // 如果聊天不存在，创建新聊天
        WUPE.chat.chat().add({
            id: new WUPE.chat.createUser(f, {intentionallyUsePrivateConstructor: true})
        }, {merge: true, add: true});
        
        // 查找刚创建的聊天并打开
        WUPE.chat.chat().find(f).then(function(n) {
            WUPE.chat.abrirChat(n);
        });
    }
};
