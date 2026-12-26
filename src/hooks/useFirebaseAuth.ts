import {
  createUserWithEmailAndPassword,
  getAuth,
  OAuthProvider,
  sendEmailVerification,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  deleteUser,
  reauthenticateWithCredential,
  EmailAuthProvider,
  User,
  UserCredential,
} from "firebase/auth";
import { useDispatch, useSelector } from "react-redux";
import { useNavigation, ParamListBase } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  AppleAuthenticationScope,
  signInAsync,
} from "expo-apple-authentication";
import { useTranslation } from "react-i18next";

import { toUserMetrics } from "@/hooks/useDatabaseSync";
import { useModal } from "@/hooks/useModal";

import { type UserDataState } from "@/types/store/UserDataState";
import { type DrinkHistoryState } from "@/types/DrinkHistoryState";
import { type GeneralState } from "@/types/store/GeneralState";

import { deleteUserData, loadUserData } from "@/utils/database";
import {
  clearAuthData,
  revokeAppleToken,
  saveAuthData,
  saveUserName,
} from "@/utils/auth";
import { useResetApp } from "@/utils/store";

import {
  ERROR_EMAIL_ALREADY_IN_USE,
  initialUserAuth,
  ERROR_APPLE_SIGNIN_CANCELLED,
} from "@/utils/constants";

import { UserAuth } from "@/models/UserAuth";

import { setUserAuth, setUserMetrics } from "@/store/userData";
import { setHistory } from "@/store/drinkHistory";

import { MainRouteName } from "@/enums/routes/MainRouteName";

type FirebaseLogin = (
  email: string,
  password: string,
  setFormErrors: (
    value: React.SetStateAction<{
      [key: string]: string;
    }>
  ) => void,
  setLoading: (isLoading: boolean) => void,
  validateForm: boolean
) => Promise<void>;

type FirebaseRegister = (
  email: string,
  password: string,
  resetFormState: () => void,
  setLoading: (isLoading: boolean) => void,
  validateForm: (isRegister: boolean) => boolean
) => Promise<void>;

type FirebaseSignInWithApple = () => void;

type FirebaseLogout = (cb?: () => void) => void;

type FirebaseRemoveAccount = (
  password: string,
  cb?: (val: boolean) => void
) => void;

/**
 * A custom hook for Firebase authentication
 * including user registration, login, signin with apple and logout functionalities.
 *
 * This hook provides three main functions:
 * - `firebaseLogin`: Log in a user with email and password.
 * - `firebaseRegister`: Register a new user with email, password, and username.
 * - `firebaseSignInWithApple`: Sign in user with Apple
 * - `firebaseLogout`: Log out the currently authenticated user.
 *
 * Note: When using functions as parameters in a hook,
 * it is generally better to return an object instead of an array.
 * This approach ensures explicit typing and avoids potential issues
 * with destructuring and undefined values.
 *
 * However, if you still prefer to return an array, make sure to
 * explicitly type the return value to prevent TypeScript from
 * inferring it as possibly undefined.
 *
 * @returns an array containing the three authentication functions
 */
function useFirebaseAuth(): {
  firebaseLogin: FirebaseLogin;
  firebaseRegister: FirebaseRegister;
  firebaseSignInWithApple: FirebaseSignInWithApple;
  firebaseLogout: FirebaseLogout;
  firebaseRemoveAccount: FirebaseRemoveAccount;
} {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const auth = getAuth();
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();

  const [openModal] = useModal();
  const { resetApp } = useResetApp();

  const isInternetReachable = useSelector(
    (state: GeneralState) => state.general.networkStatus.isReachable
  );

  const userMetrics = useSelector(
    (state: UserDataState) => state.userData.userMetrics
  );
  const userDrinkHistory = useSelector(
    (state: DrinkHistoryState) => state.drinkHistory
  );
  const userAuth = useSelector(
    (state: UserDataState) => state.userData.userAuth
  );

  /**
   * Load the data of the user who just signed in and hydrate the redux store.
   * On the first login, the data of the device becomes part of the account.
   */
  const completeLogin = async (user: User, defaultName: string | null) => {
    const { drinks, profile, userName } = await loadUserData(
      user.uid,
      userDrinkHistory,
      userMetrics
    );

    const authData: UserAuth = {
      isLoggedIn: true,
      userName:
        user.displayName || userName || userAuth.userName || defaultName,
      email: user.email,
      uid: user.uid,
    };
    if (authData.userName) saveUserName(authData.userName);

    // Save auth data (token, uid, name, etc.) to local storage
    saveAuthData(authData);

    // Wait for the storage, the user counts as logged in once everything is there
    await dispatch(setHistory(drinks));
    if (profile) dispatch(setUserMetrics(toUserMetrics(profile)));
    dispatch(setUserAuth(authData));
  };

  /**
   * Sign out again if the data could not be loaded or saved, so that the user
   * can retry and nothing gets overwritten in the meantime.
   */
  const abortLogin = async (error: unknown) => {
    console.error("Login aborted:", error);
    await signOut(auth);
    await clearAuthData();
    openModal({ modalText: t("error.dataFetchFailedErr") });
  };

  const firebaseLogin: FirebaseLogin = async (
    email,
    password,
    setFormErrors,
    setLoading,
    validateForm
  ) => {
    setLoading(true);

    // Display form errors if form invalid
    if (!validateForm) {
      setLoading(false);
      return;
    }

    try {
      // Sign in user
      const userCredentials = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      const user = userCredentials.user;

      // Immediately sign out user if email not verified
      if (!user.emailVerified) {
        await signOut(auth);
        setLoading(false);
        openModal({
          modalText: t("error.unverifiedEmailErr"),
        });
        return;
      }

      try {
        await completeLogin(user, null);
      } catch (error) {
        await abortLogin(error);
        setLoading(false);
        return;
      }
      setLoading(false);

      // Navigate to home screen after successful login
      navigation.navigate(MainRouteName.Home);
    } catch (error) {
      let errMsg = "";

      if (error instanceof Error) {
        errMsg = error.message;
      }

      if (errMsg.includes("invalid-email")) {
        setFormErrors((prevErrors) => ({
          ...prevErrors,
          email: t("validation.invalidEmail"),
        }));
      } else if (errMsg.includes("invalid-credential")) {
        setFormErrors((prevErrors) => ({
          ...prevErrors,
          email: t("validation.wrongEmailOrPw"),
        }));
      } else {
        openModal({
          modalText: t("error.general"),
        });
      }
      console.error(errMsg);
      setLoading(false);
    }
  };

  const firebaseRegister: FirebaseRegister = async (
    email,
    password,
    resetFormState,
    setLoading,
    validateForm
  ) => {
    setLoading(true);

    // Display form errors if form invalid
    if (!validateForm(true)) {
      setLoading(false);
      return;
    }

    try {
      // Create user in firebase
      let userCredentials: UserCredential | null = null;
      try {
        userCredentials = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );
      } catch (err) {
        if (
          err instanceof Error &&
          err.message.includes("auth/email-already-in-use")
        ) {
          throw ERROR_EMAIL_ALREADY_IN_USE;
        }
        throw err;
      }

      const user = userCredentials.user;

      if (userAuth.userName) await saveUserName(userAuth.userName);

      // Send the email verification to the email the user input in the form
      await sendEmailVerification(user);

      setLoading(false);

      openModal({
        modalText: t("settings.account.verifyEmail"),
        onConfirm: () => {
          navigation.navigate(MainRouteName.Home);
        },
      });

      resetFormState();
      setLoading(false);
    } catch (error) {
      setLoading(false);

      /* Handle errors */
      switch (error) {
        case ERROR_EMAIL_ALREADY_IN_USE:
          openModal({
            modalText: t("error.emailAlreadyInUse"),
          });
          return;
      }

      openModal({
        modalText: t("error.general"),
      });
    }
  };

  const firebaseSignInWithApple = async () => {
    try {
      // Get credentials from Apple
      const appleCredentials = await signInAsync({
        requestedScopes: [
          AppleAuthenticationScope.FULL_NAME,
          AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!appleCredentials.identityToken) {
        console.error("Couldn't fetch identityToken from appleCredentials");
        openModal({
          modalText: t("error.general"),
        });
        return;
      }

      // Create an OAuth credential using the Apple ID token
      const appleProvider = new OAuthProvider("apple.com");
      const credentials = appleProvider.credential({
        idToken: appleCredentials.identityToken,
      });

      // Sign in with Firebase using the Apple credentials
      const userCredential = await signInWithCredential(auth, credentials);
      const user = userCredential.user;

      // In rare cases apple could return a nil email
      if (!user.email) {
        console.error("Apple returned nil email");
        openModal({
          modalText: t("error.general"),
        });
        return;
      }

      try {
        await completeLogin(user, "Apple user :)");
      } catch (error) {
        await abortLogin(error);
        return;
      }

      // Navigate to home screen after successful signin
      navigation.navigate(MainRouteName.Home);
    } catch (e) {
      if (e instanceof Error && e.message !== ERROR_APPLE_SIGNIN_CANCELLED) {
        openModal({
          modalText: t("error.general"),
        });
      }
      console.error(e);
    }
  };

  const firebaseLogout: FirebaseLogout = async (cb) => {
    try {
      // Sign out user
      await signOut(auth);

      // Reset userAuth object in store and clear user data
      dispatch(setUserAuth(initialUserAuth));
      await clearAuthData();

      // Execute callback after logging out
      if (cb) cb();

      resetApp();
    } catch (error) {
      console.error("Error signing out:", error);
      openModal({
        modalText: t("error.logoutErr"),
      });
    }
  };

  /** Returns the authorization code of the new login for Apple users */
  const reauthenticateUser = async (
    providerId: string,
    password?: string
  ): Promise<string | null> => {
    const user = auth.currentUser;

    if (!user) throw new Error("No authenticated user found");

    if (providerId === "password") {
      if (!userAuth.email || !password)
        throw new Error("User email or password missing");

      const credentials = EmailAuthProvider.credential(
        userAuth.email,
        password
      );

      await reauthenticateWithCredential(user, credentials);
      return null;
    } else if (providerId === "apple.com") {
      const appleCredentials = await signInAsync({
        requestedScopes: [
          AppleAuthenticationScope.FULL_NAME,
          AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!appleCredentials.identityToken)
        throw new Error("Failed to obtain Apple identity token");

      const credential = new OAuthProvider("apple.com").credential({
        idToken: appleCredentials.identityToken,
      });

      await reauthenticateWithCredential(user, credential);
      return appleCredentials.authorizationCode;
    }

    throw new Error("Unsupported provider for reauthentication");
  };

  const firebaseRemoveAccount: FirebaseRemoveAccount = async (
    password,
    cb?
  ) => {
    try {
      if (!isInternetReachable) {
        openModal({ modalText: t("error.noInternetErr") });
        cb && cb(false);
        return;
      }

      const user = auth.currentUser;
      if (!user || !user.providerData[0])
        throw new Error("No user or provider data found");

      const providerId = user.providerData[0].providerId;
      const appleCode = await reauthenticateUser(providerId, password);

      // Needs the account, so it has to happen before the deletion
      if (appleCode) {
        try {
          await revokeAppleToken(await user.getIdToken(), appleCode);
        } catch (error) {
          // The user's wish to delete the account is more important
          console.error("Error revoking the Apple token:", error);
        }
      }

      // Delete the data of the user from the server and from Firestore
      await deleteUserData(user.uid);

      // Delete user from firebase auth
      await deleteUser(user);

      dispatch(setUserAuth(initialUserAuth));
      await clearAuthData();

      navigation.navigate(MainRouteName.Home);
      openModal({ modalText: t("settings.account.accountDeleted") });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes("auth/invalid-credential")
      ) {
        openModal({ modalText: t("validation.wrongPw") });
        cb && cb(false);
        return;
      }
      openModal({ modalText: t("error.removeAccountErr") });
      cb && cb(false);
    }
  };

  return {
    firebaseLogin,
    firebaseRegister,
    firebaseSignInWithApple,
    firebaseLogout,
    firebaseRemoveAccount,
  };
}

export { useFirebaseAuth };
