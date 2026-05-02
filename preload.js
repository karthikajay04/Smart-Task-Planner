const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    readTasks: () => ipcRenderer.invoke('read-tasks'),
    saveTasks: (tasks) => ipcRenderer.invoke('save-tasks', tasks),
    readDailyTasks: () => ipcRenderer.invoke('read-daily-tasks'),
    saveDailyTasks: (tasks) => ipcRenderer.invoke('save-daily-tasks', tasks),
    showNotification: (options) => ipcRenderer.send('show-notification', options),
    onQuickAdd: (callback) => ipcRenderer.on('trigger-quick-add', callback)
});
