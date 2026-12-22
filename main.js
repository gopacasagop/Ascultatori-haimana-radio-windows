const { app, BrowserWindow, Menu, Tray, dialog, ipcMain, shell, session, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

const APP_ID = 'ro.haimanaradio.studio';
const APP_TITLE = 'Haimana Radio • DJ GOP Ovidiu Studio Profesional';
const AUTHOR_NAME = 'DJ GOP Ovidiu';
const CONTACT_EMAIL = 'gopacasagop@gmail.com';
const CONTACT_PHONE = '+40 766 517 650';
const CONTACT_WA = 'https://wa.me/40766517650';
const WEBSITE_MAIN = 'https://haimanaradio.go.ro';
const WEBSITE_BACKUP = 'https://haimanaradio.home.ro';
const PRIVACY_URL = 'https://haimanaradio.go.ro/privacy';

app.setAppUserModelId(APP_ID);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let mainWindow = null;
let tray = null;

function getIconPath() {
  const ico = path.join(__dirname, 'build', 'icon.ico');
  const png = path.join(__dirname, 'build', 'icon.png');
  if (process.platform === 'win32' && fs.existsSync(ico)) return ico;
  if (fs.existsSync(png)) return png;
  return ico;
}

function getTrayIconPath() {
  const trayPng = path.join(__dirname, 'build', 'tray-icon.png');
  if (fs.existsSync(trayPng)) return trayPng;
  return getIconPath();
}

function showAboutDialog() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'build', 'icon.png'));
  dialog.showMessageBox(mainWindow, {
    type: 'info',
    title: 'Despre aplicație & Contact',
    icon: icon.isEmpty() ? undefined : icon,
    message: APP_TITLE,
    detail: [
      `Versiune: ${app.getVersion()}`,
      '',
      'Descriere:',
      'Aplicația oficială desktop pentru Windows a postului Haimana Radio.',
      'Include player radio live cu vizualizator/orgă de lumini, acces la Chat Live și',
      'Playerul DJ GOP Ovidiu Studio Profesional (2 deck-uri, EQ 10 benzi, 24 pad-uri SFX, microfon/talkover).',
      '',
      `Creator / Fondator: ${AUTHOR_NAME}`,
      `Telefon / WhatsApp: ${CONTACT_PHONE}`,
      `E-mail: ${CONTACT_EMAIL}`,
      `Website: ${WEBSITE_MAIN}`,
      `Website backup: ${WEBSITE_BACKUP}`,
      '',
      `© ${new Date().getFullYear()} Haimana Radio • ${AUTHOR_NAME}. Toate drepturile rezervate.`
    ].join('\n'),
    buttons: ['OK', 'Deschide Website', 'WhatsApp', 'Trimite E-mail'],
    defaultId: 0
  }).then((res) => {
    if (res.response === 1) shell.openExternal(WEBSITE_MAIN);
    if (res.response === 2) shell.openExternal(CONTACT_WA);
    if (res.response === 3) shell.openExternal(`mailto:${CONTACT_EMAIL}`);
  });
}

function openExternalOrChild(targetUrl) {
  if (!targetUrl) return;
  let finalUrl = targetUrl;
  if (targetUrl.startsWith('/chat') || targetUrl.endsWith('/chat')) {
    finalUrl = `${WEBSITE_MAIN}/chat`;
  }
  if (finalUrl.startsWith('mailto:') || finalUrl.startsWith('tel:') || finalUrl.includes('wa.me/')) {
    shell.openExternal(finalUrl);
    return;
  }
  try {
    const u = new URL(finalUrl);
    const isHaimana = u.hostname === 'haimanaradio.go.ro' || u.hostname === 'haimanaradio.home.ro';
    if (isHaimana && (u.pathname.startsWith('/chat') || u.pathname.startsWith('/privacy') || u.pathname.startsWith('/terms'))) {
      const child = new BrowserWindow({
        width: 1180,
        height: 780,
        minWidth: 800,
        minHeight: 560,
        title: u.pathname.startsWith('/chat') ? 'Haimana Radio • Chat Live' : APP_TITLE,
        icon: getIconPath(),
        backgroundColor: '#070b14',
        autoHideMenuBar: true,
        webPreferences: {
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: true
        }
      });
      child.webContents.setWindowOpenHandler(({ url }) => {
        shell.openExternal(url);
        return { action: 'deny' };
      });
      child.loadURL(finalUrl);
      return;
    }
    shell.openExternal(finalUrl);
  } catch (_) {
    shell.openExternal(finalUrl);
  }
}

function buildMenu() {
  const template = [
    {
      label: 'Aplicație',
      submenu: [
        { label: 'Deschide Chat Live', click: () => openExternalOrChild(`${WEBSITE_MAIN}/chat`) },
        { label: 'Website Haimana Radio', click: () => shell.openExternal(WEBSITE_MAIN) },
        { type: 'separator' },
        { label: 'Reîncarcă', accelerator: 'CmdOrCtrl+R', click: () => mainWindow && mainWindow.reload() },
        { label: 'Ecran complet', accelerator: 'F11', role: 'togglefullscreen' },
        { type: 'separator' },
        { label: 'Ieșire', accelerator: 'Alt+F4', click: () => { app.isQuiting = true; app.quit(); } }
      ]
    },
    {
      label: 'Ajutor',
      submenu: [
        { label: 'Despre aplicație & Contact', click: showAboutDialog },
        { label: 'WhatsApp: ' + CONTACT_PHONE, click: () => shell.openExternal(CONTACT_WA) },
        { label: 'E-mail: ' + CONTACT_EMAIL, click: () => shell.openExternal(`mailto:${CONTACT_EMAIL}`) },
        { type: 'separator' },
        { label: 'Politica de confidențialitate', click: () => openExternalOrChild(PRIVACY_URL) }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createTray() {
  try {
    const icon = nativeImage.createFromPath(getTrayIconPath());
    tray = new Tray(icon.isEmpty() ? getIconPath() : icon);
    tray.setToolTip(APP_TITLE);
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Deschide Haimana Radio',
        click: () => {
          if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.show();
            mainWindow.focus();
          }
        }
      },
      { label: 'Despre & Contact', click: showAboutDialog },
      { type: 'separator' },
      { label: 'Ieșire', click: () => { app.isQuiting = true; app.quit(); } }
    ]);
    tray.setContextMenu(contextMenu);
    tray.on('double-click', () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      }
    });
  } catch (err) {
    console.error('Tray init warning:', err);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    title: APP_TITLE,
    icon: getIconPath(),
    backgroundColor: '#070b14',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false,
      backgroundThrottling: false
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternalOrChild(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      openExternalOrChild(url);
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.handle('gop:write-now-playing', async (_event, songTitle) => {
  const clean = String(songTitle || '').replace(/[\r\n]+/g, ' ').trim();
  if (!clean) return { ok: false };
  const dirs = [];
  if (process.env.PORTABLE_EXECUTABLE_DIR) dirs.push(process.env.PORTABLE_EXECUTABLE_DIR);
  dirs.push(path.dirname(app.getPath('exe')));
  dirs.push(app.getPath('userData'));

  for (const dir of dirs) {
    try {
      const target = path.join(dir, 'now_playing.txt');
      fs.writeFileSync(target, clean, 'utf8');
      return { ok: true, path: target };
    } catch (_) {}
  }
  return { ok: false };
});

ipcMain.handle('gop:show-about', async () => {
  showAboutDialog();
  return { ok: true };
});

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    const allowed = ['media', 'audioCapture', 'notifications', 'fullscreen', 'clipboard-read', 'clipboard-sanitized-write'];
    callback(allowed.includes(permission));
  });

  buildMenu();
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
