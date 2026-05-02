const { app, BrowserWindow, ipcMain, Notification, globalShortcut, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

const userDataPath = app.getPath('userData');
const dataFilePath = path.join(userDataPath, 'tasks.json');
const dailyDataFilePath = path.join(userDataPath, 'daily_tasks.json');

let win = null;
let tray = null;
let isQuitting = false;

const createWindow = () => {
    win = new BrowserWindow({
        width: 1000,
        height: 700,
        minWidth: 800,
        minHeight: 600,
        autoHideMenuBar: true,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    win.loadFile('index.html');

    win.on('close', (event) => {
        if (!isQuitting) {
            event.preventDefault();
            win.hide();
        }
    });
};

app.whenReady().then(() => {
    createWindow();

    // Setup System Tray
    const iconDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAHklEQVR42mNgoBJgIkwNMFCMoH4QGDAwuMIAzSAAAExJAhb4i1bHAAAAAElFTkSuQmCC';
    const icon = nativeImage.createFromDataURL(iconDataUrl);
    tray = new Tray(icon);
    
    const contextMenu = Menu.buildFromTemplate([
        { label: 'Open Smart Planner', click: () => win.show() },
        { label: 'Quit', click: () => {
            isQuitting = true;
            app.quit();
        }}
    ]);
    
    tray.setToolTip('Smart Task Planner');
    tray.setContextMenu(contextMenu);

    tray.on('click', () => {
        win.show();
    });

    globalShortcut.register('CommandOrControl+Shift+A', () => {
        if (win) {
            win.show();
            win.focus();
            win.webContents.send('trigger-quick-add');
        }
    });

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('will-quit', () => {
    globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// IPC handlers
ipcMain.handle('read-tasks', () => {
    try {
        if (!fs.existsSync(dataFilePath)) {
            return [];
        }
        const data = fs.readFileSync(dataFilePath, 'utf-8');
        return JSON.parse(data);
    } catch (err) {
        console.error('Failed to read tasks', err);
        return [];
    }
});

ipcMain.handle('save-tasks', (event, tasks) => {
    try {
        fs.writeFileSync(dataFilePath, JSON.stringify(tasks, null, 2));
        return true;
    } catch (err) {
        console.error('Failed to save tasks', err);
        return false;
    }
});

ipcMain.handle('read-daily-tasks', () => {
    try {
        if (!fs.existsSync(dailyDataFilePath)) {
            return [];
        }
        const data = fs.readFileSync(dailyDataFilePath, 'utf-8');
        return JSON.parse(data);
    } catch (err) {
        console.error('Failed to read daily tasks', err);
        return [];
    }
});

ipcMain.handle('save-daily-tasks', (event, tasks) => {
    try {
        fs.writeFileSync(dailyDataFilePath, JSON.stringify(tasks, null, 2));
        return true;
    } catch (err) {
        console.error('Failed to save daily tasks', err);
        return false;
    }
});

ipcMain.on('show-notification', (event, { title, body }) => {
    if (Notification.isSupported()) {
        new Notification({ title, body }).show();
    }
});
