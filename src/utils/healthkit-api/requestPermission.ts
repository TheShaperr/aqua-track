import {
  isHealthDataAvailable,
  requestAuthorization,
} from "@kingstinct/react-native-healthkit";

import { WATER } from "@/utils/healthkit-api/water";

/** iOS shows the permission sheet only the first time */
const requestHealthKitPermission = async () => {
  try {
    if (!isHealthDataAvailable()) return;

    await requestAuthorization({ toRead: [WATER], toShare: [WATER] });
  } catch (error) {
    console.error("Error initializing HealthKit: ", error);
  }
};

export { requestHealthKitPermission };
