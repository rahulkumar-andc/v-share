import app from './app.js';
import config from './config.js';

const { port, nodeEnv } = config;

app.listen(port, () => {
    console.log(`
  ╔══════════════════════════════════════════════╗
  ║         🚀 VillenShare Server                ║
  ╠══════════════════════════════════════════════╣
  ║  Port:        ${String(port).padEnd(30)}║
  ║  Environment: ${nodeEnv.padEnd(30)}║
  ║  S3 Bucket:   ${(config.aws.bucketName || 'NOT SET').padEnd(30)}║
  ╚══════════════════════════════════════════════╝
  `);

    if (!config.aws.accessKeyId || !config.aws.secretAccessKey || !config.aws.bucketName) {
        console.warn(
            '  ⚠️  AWS credentials or bucket name not set. S3 operations will fail.\n' +
            '     Copy .env.example to .env and fill in your AWS credentials.\n'
        );
    }
});
