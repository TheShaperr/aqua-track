import { getAuth, updateProfile } from "firebase/auth";

/**
 * Keeps the name of the user in their Firebase account, so that it is known on
 * their next device. An existing name is not changed.
 */
const saveUserName = async (userName: string) => {
  const user = getAuth().currentUser;
  if (!user || user.displayName) return;

  try {
    await updateProfile(user, { displayName: userName });
  } catch (error) {
    console.error("Error saving the name of the user:", error);
  }
};

export { saveUserName };
