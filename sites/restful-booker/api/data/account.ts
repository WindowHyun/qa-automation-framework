import demo from './demo-account.json';

/** 공개 데모 계정. 다른 환경에서는 환경 변수로 바꾼다. */
export const account = {
  username: process.env.API_USERNAME ?? demo.username,
  password: process.env.API_PASSWORD ?? demo.password,
};
