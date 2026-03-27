// Troll City World - Gamepad Controller (Xbox Support)
const GamepadController = {
    gamepad: null,
    index: -1,
    connected: false,
    deadzone: 0.15,
    buttons: {},
    axes: {},
    prevButtons: {},
    vibrationSupported: false,

    init() {
        window.addEventListener('gamepadconnected', (e) => {
            this.gamepad = e.gamepad;
            this.index = e.gamepad.index;
            this.connected = true;
            this.vibrationSupported = !!e.gamepad.vibrationActuator;
            console.log('Xbox Controller connected: ' + e.gamepad.id);
            BuildingInteractions.showMessage('Xbox Controller Connected!');
        });

        window.addEventListener('gamepaddisconnected', (e) => {
            this.connected = false;
            this.gamepad = null;
            this.index = -1;
            console.log('Controller disconnected');
            BuildingInteractions.showMessage('Controller Disconnected');
        });
    },

    update() {
        if (!this.connected) return;
        const gp = navigator.getGamepads()[this.index];
        if (!gp) return;

        // Store previous button states
        this.prevButtons = { ...this.buttons };

        // Read buttons
        gp.buttons.forEach((btn, i) => {
            this.buttons[i] = btn.pressed;
        });

        // Read axes with deadzone
        gp.axes.forEach((axis, i) => {
            this.axes[i] = Math.abs(axis) < this.deadzone ? 0 : axis;
        });
    },

    // Button mappings for Xbox controllers
    // A=0, B=1, X=2, Y=3, LB=4, RB=5, LT=6, RT=7, Back=8, Start=9, LS=10, RS=11
    // DPad: Up=12, Down=13, Left=14, Right=15

    isPressed(buttonIndex) {
        return !!this.buttons[buttonIndex];
    },

    justPressed(buttonIndex) {
        return !!this.buttons[buttonIndex] && !this.prevButtons[buttonIndex];
    },

    getLeftStick() {
        return {
            x: this.axes[0] || 0,
            y: this.axes[1] || 0
        };
    },

    getRightStick() {
        return {
            x: this.axes[2] || 0,
            y: this.axes[3] || 0
        };
    },

    getLeftTrigger() {
        return this.axes[6] || 0;
    },

    getRightTrigger() {
        return this.axes[7] || 0;
    },

    // Convert gamepad input to keyboard-like keys for the existing input system
    getKeys() {
        if (!this.connected) return {};
        const stick = this.getLeftStick();
        return {
            'KeyW': stick.y < -this.deadzone,
            'KeyS': stick.y > this.deadzone,
            'KeyA': stick.x < -this.deadzone,
            'KeyD': stick.x > this.deadzone,
            'ShiftLeft': this.isPressed(10), // Left stick press = run
            'Space': this.isPressed(0), // A = jump/interact
            'KeyE': this.isPressed(2), // X = enter vehicle
            'KeyR': this.isPressed(1), // B = reload
            'KeyF': this.isPressed(3), // Y = interact
            'Digit1': this.isPressed(4), // LB = weapon 1
            'Digit2': this.isPressed(5), // RB = weapon 2
            'Tab': this.isPressed(8), // Back = mission log
            'Escape': this.isPressed(9) // Start = pause
        };
    },

    getMouseDelta() {
        if (!this.connected) return { dx: 0, dy: 0 };
        const stick = this.getRightStick();
        return {
            dx: stick.x * 15,
            dy: stick.y * 15
        };
    },

    isShooting() {
        if (!this.connected) return false;
        // Right trigger for shooting
        const rt = this.axes[7] || 0;
        return rt > 0.3;
    },

    vibrate(duration, strongMagnitude, weakMagnitude) {
        if (!this.vibrationSupported || !this.gamepad) return;
        try {
            this.gamepad.vibrationActuator.playEffect('dual-rumble', {
                duration: duration,
                strongMagnitude: strongMagnitude || 1.0,
                weakMagnitude: weakMagnitude || 0.5
            });
        } catch (e) {}
    }
};
