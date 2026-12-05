import mongoose from 'mongoose';
import dns from 'node:dns';

const connectMongoDB = async () => {
  const { MONGO_URL } = process.env;

  if (!MONGO_URL) {
    throw new Error('MONGO_URL is not defined in the environment');
  }

  const dnsServers = process.env.DNS_SERVERS?.split(',')
    .map((server) => server.trim())
    .filter(Boolean);

  if (dnsServers?.length) {
    dns.setServers(dnsServers);
  }

  await mongoose.connect(MONGO_URL);
  console.log('✅ MongoDB connection established successfully');
};

export default connectMongoDB;
