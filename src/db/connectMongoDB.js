import mongoose from 'mongoose';

const connectMongoDB = async () => {
  const { MONGO_URL } = process.env;

  if (!MONGO_URL) {
    throw new Error('MONGO_URL is not defined in the environment');
  }

  await mongoose.connect(MONGO_URL);
  console.log('✅ MongoDB connection established successfully');
};

export default connectMongoDB;
