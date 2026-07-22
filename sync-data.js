const mariadb = require('mariadb');
require('dotenv').config();

async function sync() {
  // Local Database Connection Options
  const localConfig = {
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: '',
    database: 'multivendorecomm'
  };

  // Remote Database Connection Options (from .env)
  const remoteUrlStr = process.env.DATABASE_URL;
  if (!remoteUrlStr) {
    console.error('ERROR: DATABASE_URL is not defined in your local .env file.');
    process.exit(1);
  }

  const remoteUrl = new URL(remoteUrlStr);
  const remoteConfig = {
    host: remoteUrl.hostname,
    port: remoteUrl.port ? parseInt(remoteUrl.port) : 3306,
    user: remoteUrl.username,
    password: decodeURIComponent(remoteUrl.password || ''),
    database: remoteUrl.pathname.replace(/^\//, ''),
    connectTimeout: 5000 // 5 seconds timeout
  };

  console.log('--- Database Sync Utility ---');
  console.log(`Local DB  : ${localConfig.user}@${localConfig.host}/${localConfig.database}`);
  console.log(`Remote DB : ${remoteConfig.user}@${remoteConfig.host}/${remoteConfig.database}`);
  console.log('-----------------------------\n');

  let localConn, remoteConn;

  try {
    console.log('Connecting to Local Database...');
    localConn = await mariadb.createConnection(localConfig);
    console.log('CONNECTED to Local DB.');
  } catch (err) {
    console.error('ERROR: Failed to connect to local database. Make sure XAMPP/WAMP/MySQL is running locally.');
    console.error(err.message);
    process.exit(1);
  }

  try {
    console.log('Connecting to Remote Hostinger Database...');
    remoteConn = await mariadb.createConnection(remoteConfig);
    console.log('CONNECTED to Remote DB.');
  } catch (err) {
    console.error('\nERROR: Failed to connect to Hostinger database.');
    console.error('Message:', err.message);
    console.error('\n👉 WORKAROUND / SOLUTION:');
    console.error('By default, Hostinger blocks external connections.');
    console.error('Please do the following to allow your local machine to connect:');
    console.error('1. Log in to Hostinger hPanel.');
    console.error('2. Go to "Databases" ➔ "Remote MySQL".');
    console.error('3. Set IP: % (to allow any IP) or set your current public IP.');
    console.error('4. Click "Create".');
    console.error('Then run this script again!\n');
    if (localConn) await localConn.end();
    process.exit(1);
  }

  // Tables to sync in order of dependency (parent tables first)
  const tables = [
    'SystemSettings',
    'User',
    'Vendor',
    'Category',
    'Brand',
    'Banner',
    'Product'
  ];

  try {
    console.log('\nDisabling foreign key checks on remote database...');
    await remoteConn.query('SET FOREIGN_KEY_CHECKS = 0');

    for (const table of tables) {
      console.log(`\nSyncing table: ${table}...`);

      // 1. Fetch data from local
      const rows = await localConn.query(`SELECT * FROM \`${table}\``);
      console.log(`  - Found ${rows.length} rows in local DB.`);

      if (rows.length === 0) {
        console.log(`  - No rows to copy for ${table}. Skipping.`);
        continue;
      }

      // 2. Clear remote table
      console.log(`  - Clearing remote table \`${table}\`...`);
      await remoteConn.query(`DELETE FROM \`${table}\``);

      // 3. Insert rows into remote
      const columns = Object.keys(rows[0]).map(col => `\`${col}\``).join(', ');
      const placeholders = Object.keys(rows[0]).map(() => '?').join(', ');
      
      console.log(`  - Inserting ${rows.length} rows into remote...`);
      for (const row of rows) {
        const values = Object.values(row);
        await remoteConn.query(
          `INSERT INTO \`${table}\` (${columns}) VALUES (${placeholders})`,
          values
        );
      }
      console.log(`  - Sync completed for ${table}.`);
    }

    console.log('\nRe-enabling foreign key checks on remote database...');
    await remoteConn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('\n🎉 SUCCESS: All local products, categories, users, vendors, and settings synced successfully to Hostinger!');

  } catch (syncErr) {
    console.error('\nERROR during sync operation:', syncErr.message);
  } finally {
    if (localConn) await localConn.end();
    if (remoteConn) await remoteConn.end();
  }
}

sync();
