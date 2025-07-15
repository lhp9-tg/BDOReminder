// Web Worker pour maintenir le timer actif en arrière-plan
let timerId = null;
let isRunning = false;
let startTime = null;
let pausedTime = 0;

self.onmessage = function (e) {
    const { type, data } = e.data;

    switch (type) {
        case 'START':
            if (!isRunning) {
                isRunning = true;
                startTime = Date.now() - pausedTime;

                // Envoyer un tick immédiatement
                self.postMessage({
                    type: 'TICK',
                    timestamp: Date.now()
                });

                // Démarrer le timer
                timerId = setInterval(() => {
                    if (isRunning) {
                        self.postMessage({
                            type: 'TICK',
                            timestamp: Date.now()
                        });
                    }
                }, 1000);
            }
            break;

        case 'PAUSE':
            if (isRunning) {
                isRunning = false;
                pausedTime = Date.now() - startTime;
                if (timerId) {
                    clearInterval(timerId);
                    timerId = null;
                }
            }
            break;

        case 'RESET':
            isRunning = false;
            pausedTime = 0;
            startTime = null;
            if (timerId) {
                clearInterval(timerId);
                timerId = null;
            }
            break;

        case 'GET_STATUS':
            self.postMessage({
                type: 'STATUS',
                isRunning,
                elapsedTime: isRunning ? Date.now() - startTime : pausedTime
            });
            break;
    }
};
