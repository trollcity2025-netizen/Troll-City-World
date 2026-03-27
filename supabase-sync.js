// Troll City World - Supabase Integration
const TrollCitySync = {
  client: null,
  user: null,
  realtimeChannel: null,
  isConnected: false,

  async init() {
    this.client = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const {
      data: { session },
    } = await this.client.auth.getSession();
    if (session) {
      this.user = session.user;
      this.isConnected = true;
      this.setupRealtime();
      return { authenticated: true, user: this.user };
    }
    return { authenticated: false };
  },

  async signIn(email, password) {
    const { data, error } = await this.client.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    this.user = data.user;
    this.isConnected = true;
    this.setupRealtime();
    return data;
  },

  async signUp(email, password, username) {
    const { data, error } = await this.client.auth.signUp({
      email,
      password,
      options: { data: { username } },
    });
    if (error) throw error;
    this.user = data.user;
    return data;
  },

  async signOut() {
    await this.client.auth.signOut();
    this.user = null;
    this.isConnected = false;
    if (this.realtimeChannel) this.realtimeChannel.unsubscribe();
  },

  setupRealtime() {
    this.realtimeChannel = this.client.channel("troll-world-sync");

    this.realtimeChannel
      .on("broadcast", { event: "player_move" }, (payload) => {
        if (typeof GameWorld !== "undefined")
          GameWorld.onRemotePlayerMove(payload);
      })
      .on("broadcast", { event: "game_event" }, (payload) => {
        if (typeof GameWorld !== "undefined") GameWorld.onGameEvent(payload);
      })
      .on("broadcast", { event: "platform_sync" }, (payload) => {
        if (typeof GameWorld !== "undefined") GameWorld.onPlatformSync(payload);
      })
      .subscribe();

    this.realtimeChannel.on("presence", { event: "sync" }, () => {
      const state = this.realtimeChannel.presenceState();
      if (typeof GameWorld !== "undefined")
        GameWorld.updateOnlinePlayers(state);
    });

    this.realtimeChannel.track({
      user_id: this.user?.id,
      username: this.user?.user_metadata?.username || "Troll",
      online_at: new Date().toISOString(),
    });
  },

  broadcastPlayerMove(position, rotation) {
    if (!this.realtimeChannel) return;
    this.realtimeChannel.send({
      type: "broadcast",
      event: "player_move",
      payload: {
        user_id: this.user?.id,
        username: this.user?.user_metadata?.username,
        position: { x: position.x, y: position.y, z: position.z },
        rotation: rotation,
      },
    });
  },

  broadcastGameEvent(eventType, data) {
    if (!this.realtimeChannel) return;
    this.realtimeChannel.send({
      type: "broadcast",
      event: "game_event",
      payload: {
        user_id: this.user?.id,
        username: this.user?.user_metadata?.username,
        type: eventType,
        data: data,
        timestamp: Date.now(),
      },
    });
  },

  async syncToPlatform(action, data) {
    if (!this.client || !this.user) return;
    try {
      const { error } = await this.client.from("game_events").insert({
        user_id: this.user.id,
        action: action,
        data: data,
        created_at: new Date().toISOString(),
      });
      if (error) console.warn("Platform sync error:", error);
    } catch (e) {
      console.warn("Platform sync failed:", e);
    }
  },

  async getCoins() {
    if (!this.client || !this.user) return 0;
    const { data } = await this.client
      .from("profiles")
      .select("coins")
      .eq("id", this.user.id)
      .single();
    return data?.coins || 0;
  },

  async getOwnedVehicles() {
    if (!this.client || !this.user) return [];
    const { data } = await this.client
      .from("user_vehicles")
      .select("*")
      .eq("user_id", this.user.id);
    return data || [];
  },

  async getOwnedProperties() {
    if (!this.client || !this.user) return [];
    const { data } = await this.client
      .from("user_properties")
      .select("*")
      .eq("user_id", this.user.id);
    return data || [];
  },

  async purchaseVehicle(vehicleId, price) {
    if (!this.client || !this.user) return false;
    const coins = await this.getCoins();
    if (coins < price) return false;
    const { error } = await this.client
      .from("user_vehicles")
      .insert({
        user_id: this.user.id,
        vehicle_id: vehicleId,
        purchased_at: new Date().toISOString(),
      });
    if (!error) {
      await this.client
        .from("profiles")
        .update({ coins: coins - price })
        .eq("id", this.user.id);
      this.broadcastGameEvent("vehicle_purchased", { vehicle: vehicleId });
    }
    return !error;
  },

  async purchaseProperty(propertyId, price) {
    if (!this.client || !this.user) return false;
    const coins = await this.getCoins();
    if (coins < price) return false;
    const { error } = await this.client
      .from("user_properties")
      .insert({
        user_id: this.user.id,
        property_id: propertyId,
        purchased_at: new Date().toISOString(),
      });
    if (!error) {
      await this.client
        .from("profiles")
        .update({ coins: coins - price })
        .eq("id", this.user.id);
      this.broadcastGameEvent("property_purchased", { property: propertyId });
    }
    return !error;
  },
};
