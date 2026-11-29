// Сызма Pro — оболочка Electron для Windows
// Автор: Саткинбаев Бектурсун
const { app, BrowserWindow, Menu, dialog } = require('electron');
const path = require('path');

// Полное аппаратное ускорение: GPU-растеризация Canvas даже на видеокартах из «чёрного списка»
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');

function createWindow() {
  const win = new BrowserWindow({
    width: 1600, height: 960, minWidth: 1000, minHeight: 640,
    backgroundColor: '#020608',
    title: 'Сызма Pro',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  Menu.setApplicationMenu(null);

  const ses = win.webContents.session;

  // Web Serial: выбор COM-порта плоттера
  ses.on('select-serial-port', async (event, portList, _wc, callback) => {
    event.preventDefault();
    if (!portList.length) {
      dialog.showMessageBox(win, { type: 'warning', title: 'Порт не найден', message: 'Плоттер не найден. Проверьте USB-кабель и драйвер CH340/CP210x.' });
      callback(''); return;
    }
    if (portList.length === 1) { callback(portList[0].portId); return; }
    const buttons = portList.map(p => p.portName + (p.displayName ? ' — ' + p.displayName : ''));
    const { response } = await dialog.showMessageBox(win, {
      type: 'question', title: 'Выбор порта', message: 'Выберите порт ЧПУ-плоттера',
      buttons: [...buttons, 'Отмена'], cancelId: buttons.length
    });
    callback(response < portList.length ? portList[response].portId : '');
  });
  ses.setPermissionCheckHandler((_wc, permission) => permission === 'serial' || permission === 'clipboard-sanitized-write');
  ses.setDevicePermissionHandler(details => details.deviceType === 'serial');

  win.loadFile(path.join(__dirname, '..', 'index.html'));
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
