import app from "./app";
import config from "./config";
import { initDB, pool } from "./config/db";


const main = async () => {
  try {
    await initDB();
    const time = await pool.query("SELECT NOW()");
    console.log("database is connect successfully on", time.rows[0].now);

    app.listen(config.port, (error) => {
      if (error) throw error;
      console.log(`server is runing on port ${config.port}`);
    });
  } catch (error) {
    console.error("Failed to connect to server", error);
    process.exit(1);
  }
};

main();