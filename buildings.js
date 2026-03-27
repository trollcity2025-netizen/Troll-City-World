// Troll City World - Building Interactions
const BuildingInteractions = {
    panels: {},
    init() {
        this.createPanels();
        this.bindKeys();
    },
    createPanels() {
        const panelConfigs = [
            { id: 'stream-panel', title: 'GO LIVE STUDIO', color: '#e74c3c', content: '<div class="panel-body"><button class="btn-primary" onclick="BuildingInteractions.startStream()">Start Streaming</button><button class="btn-secondary" onclick="BuildingInteractions.stopStream()">Stop Stream</button></div>' },
            { id: 'coin-panel', title: 'COIN STORE', color: '#f1c40f', content: '<div class="panel-body"><div class="coin-balance">Troll Coins: <span id="coin-balance-display">0</span></div><div class="coin-packages" id="coin-packages"></div></div>' },
            { id: 'pods-panel', title: 'TROLL PODS', color: '#3498db', content: '<div class="panel-body"><div class="pod-list" id="pod-list"></div><button class="btn-primary" onclick="BuildingInteractions.createPod()">Create Pod</button></div>' },
            { id: 'court-panel', title: 'TROLL COURT', color: '#9b59b6', content: '<div class="panel-body"><div class="court-actions"><button class="btn-guilty" onclick="BuildingInteractions.voteCourt("guilty")">Guilty</button><button class="btn-innocent" onclick="BuildingInteractions.voteCourt("innocent")">Innocent</button></div></div>' },
            { id: 'jail-panel', title: 'TROLL JAIL', color: '#2c3e50', content: '<div class="panel-body"><div class="jail-status"><p>You are free!</p></div></div>' },
            { id: 'town-panel', title: 'TROLL TOWN HQ', color: '#2ecc71', content: '<div class="panel-body"><div class="town-tabs"><button class="tab active" onclick="BuildingInteractions.switchTownTab("vehicles")">Vehicles</button><button class="tab" onclick="BuildingInteractions.switchTownTab("properties")">Properties</button></div><div id="town-content"></div></div>' }
        ];
        panelConfigs.forEach(cfg => {
            const panel = document.createElement('div');
            panel.id = cfg.id;
            panel.className = 'game-panel';
            panel.innerHTML = '<div class="panel-header" style="background:' + cfg.color + '"><h2>' + cfg.title + '</h2><button class="panel-close" onclick="BuildingInteractions.closePanel(\'' + cfg.id + '\')">×</button></div>' + cfg.content;
            panel.style.display = 'none';
            document.body.appendChild(panel);
            this.panels[cfg.id] = panel;
        });
    },
    bindKeys() {
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeAllPanels();
            if (e.key === 'f' || e.key === 'F') {
                if (typeof GameWorld !== 'undefined' && typeof CityBuilder !== 'undefined' && typeof PlayerController !== 'undefined') {
                    const building = CityBuilder.getNearbyBuilding(PlayerController.getPosition());
                    if (building) this.interactWith(building);
                }
            }
        });
    },
    interactWith(building) {
        const map = { streamStudio: 'stream-panel', coinStore: 'coin-panel', trollPods: 'pods-panel', trollCourt: 'court-panel', jail: 'jail-panel', trollTown: 'town-panel' };
        const id = map[building.type];
        if (id) {
            this.closeAllPanels();
            document.getElementById(id).style.display = 'block';
            if (building.type === 'trollTown' && typeof VehicleSystem !== 'undefined') this.populateVehicleShop();
            if (building.type === 'coinStore') this.updateCoinBalance();
            if (typeof GameWorld !== 'undefined') {
                GameWorld.broadcastGameEvent('enter_building', { building: building.type });
                if (typeof TrollCitySync !== 'undefined') TrollCitySync.syncToPlatform('enter_building', { building: building.type });
            }
        }
    },
    closePanel(id) { document.getElementById(id).style.display = 'none'; },
    closeAllPanels() { document.querySelectorAll('.game-panel').forEach(p => p.style.display = 'none'); },
    async startStream() {
        if (typeof GameWorld !== 'undefined') GameWorld.broadcastGameEvent('stream_start', {});
        if (typeof TrollCitySync !== 'undefined') TrollCitySync.syncToPlatform('stream_start', {});
        this.showMessage('You are now LIVE!');
    },
    async stopStream() {
        if (typeof GameWorld !== 'undefined') GameWorld.broadcastGameEvent('stream_stop', {});
        if (typeof TrollCitySync !== 'undefined') TrollCitySync.syncToPlatform('stream_stop', {});
        this.showMessage('Stream ended');
    },
    async buyCoins(amount, price) { this.showMessage('Purchase initiated'); },
    async updateCoinBalance() {
        if (typeof TrollCitySync !== 'undefined') {
            const coins = await TrollCitySync.getCoins();
            const el = document.getElementById('coin-balance-display');
            if (el) el.textContent = coins;
        }
    },
    joinPod(podId) {
        if (typeof GameWorld !== 'undefined') GameWorld.broadcastGameEvent('join_pod', { pod: podId });
        if (typeof TrollCitySync !== 'undefined') TrollCitySync.syncToPlatform('join_pod', { pod: podId });
        this.showMessage('Joining ' + podId + ' pod...');
    },
    createPod() { this.showMessage('Create pod feature coming soon!'); },
    voteCourt(verdict) {
        if (typeof GameWorld !== 'undefined') GameWorld.broadcastGameEvent('court_vote', { verdict });
        if (typeof TrollCitySync !== 'undefined') TrollCitySync.syncToPlatform('court_vote', { verdict });
        this.showMessage('You voted ' + verdict.toUpperCase() + '!');
    },
    populateVehicleShop() {
        const grid = document.getElementById('town-content');
        if (!grid || typeof VehicleSystem === 'undefined') return;
        grid.innerHTML = '';
        VehicleSystem.availableVehicles.forEach(v => {
            const card = document.createElement('div');
            card.className = 'shop-card';
            card.innerHTML = '<div class="shop-card-icon" style="background:#' + v.color.toString(16).padStart(6, '0') + '">V</div><div class="shop-card-name">' + v.name + '</div><div class="shop-card-price">' + v.price + ' coins</div><button class="btn-primary" onclick="BuildingInteractions.purchaseVehicle(\'' + v.id + '\', ' + v.price + ')">Buy</button>';
            grid.appendChild(card);
        });
    },
    async purchaseVehicle(vehicleId, price) {
        if (typeof TrollCitySync !== 'undefined') {
            const success = await TrollCitySync.purchaseVehicle(vehicleId, price);
            this.showMessage(success ? 'Purchased!' : 'Not enough coins!');
        }
    },
    async purchaseProperty(propertyId, price) {
        if (typeof TrollCitySync !== 'undefined') {
            const success = await TrollCitySync.purchaseProperty(propertyId, price);
            this.showMessage(success ? 'Purchased!' : 'Not enough coins!');
        }
    },
    switchTownTab(tab) { this.showMessage('Switched to ' + tab); },
    showMessage(text) {
        const el = document.getElementById('message-display');
        if (el) { el.textContent = text; el.style.opacity = '1'; setTimeout(() => el.style.opacity = '0', 3000); }
    }
};
