// Debug version to catch errors
window.addEventListener("error", function (e) {
  console.error("Global error:", e.error);
  console.error("Error stack:", e.error.stack);
  alert("Game Error: " + e.error.message + "\nSee console for details");
});

// Also wrap GameWorld.init in try-catch
const originalInit = GameWorld.init;
GameWorld.init = async function () {
  try {
    await originalInit.call(this);
  } catch (e) {
    console.error("GameWorld.init failed:", e);
    alert("Failed to initialize game: " + e.message);
    throw e;
  }
};
