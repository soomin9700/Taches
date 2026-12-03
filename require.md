npm install-scripts approve @firebase/util protobufjs
npm install @capacitor/core@8.6.2
npm install --save-dev @capacitor/cli@8.6.2








# transformer en apk
npx cap sync android

export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
export PATH=$JAVA_HOME/bin:$PATH

cd android
./gradlew assembleDebug