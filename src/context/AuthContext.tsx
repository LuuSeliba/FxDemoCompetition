import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { User } from '../types';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';

interface AuthContextType {
  currentUser: User | null;
  users: User[];
  login: (email: string, pass: string) => Promise<boolean>;
  logout: () => void;
  register: (details: Omit<User, 'id' | 'paid' | 'verified' | 'isAdmin' | 'password'>) => Promise<boolean>;
  togglePaymentStatus: (userId: string) => Promise<void>;
  toggleVerificationStatus: (userId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ADMIN_EMAIL = 'Winniefsq@outlook.com';
const ADMIN_PASSWORD = '198910Lorraine';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    const q = query(collection(db, "users"));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const usersData: User[] = [];
      querySnapshot.forEach((doc) => {
        usersData.push({ id: doc.id, ...doc.data() } as User);
      });
      setUsers(usersData);
    });

    return () => unsubscribe();
  }, []);


  const sendRegistrationEmails = (userDetails: Omit<User, 'password'> & { id: string }) => {
    // This function simulates sending emails to the user and admin upon registration.
    const paymentLink = `${window.location.origin}${window.location.pathname}#/payment`;

    // 1. Simulate sending email to the new user
    console.log('--- SIMULATING EMAIL TO USER ---');
    console.log(`To: ${userDetails.email}`);
    console.log('Subject: Registration Confirmed – Forex Demo Trading Competition');
    console.log(`
      Hi ${userDetails.username},

      Thank you for registering for the Forex Demo Trading Competition!

      To confirm your spot, please complete your entry fee payment of R300 by visiting the payment page:
      ${paymentLink}

      Once your payment is confirmed, your account will be verified, and you will become eligible to appear on the leaderboard.

      Happy Trading,
      The FX Compete Team
    `);
    console.log('---------------------------------');


    // 2. Simulate sending notification email to the admin
    const adminEmail = 'luuseliba@gmail.com'; // Replace with actual admin email
    console.log('--- SIMULATING EMAIL TO ADMIN ---');
    console.log(`To: ${adminEmail}`);
    console.log('Subject: New Participant Registered – Forex Demo Trading Competition');
    console.log(`
      A new participant has registered for the Forex Demo Trading Competition:

      Username: ${userDetails.username}
      Full Name: ${userDetails.fullName}
      Email: ${userDetails.email}
      WhatsApp Number: ${userDetails.phone}
      OctaFX Demo Account Number: ${userDetails.accountNumber}
      Trading Platform: ${userDetails.tradingPlatform}

      Please verify the account and payment status in the admin dashboard.
    `);
    console.log('---------------------------------');
  };

  const login = async (email: string, pass: string): Promise<boolean> => {
    if (email.toLowerCase() === ADMIN_EMAIL.toLowerCase() && pass === ADMIN_PASSWORD) {
        const adminUser: User = {
          id: 'admin-user',
          username: 'Winniefsq',
          fullName: 'Administrator',
          email: ADMIN_EMAIL,
          phone: 'N/A',
          accountNumber: 'N/A',
          investorPassword: 'N/A',
          tradingPlatform: 'N/A',
          paid: true,
          verified: true,
          isAdmin: true,
        };
        setCurrentUser(adminUser);
        return true;
    }
    console.error("Invalid admin credentials provided.");
    return false;
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const register = async (details: Omit<User, 'id' | 'paid' | 'verified' | 'isAdmin' | 'password'>): Promise<boolean> => {
    const existingUserQuery = query(
      collection(db, 'users'),
      where('username', '==', details.username)
    );
    const existingEmailQuery = query(
      collection(db, 'users'),
      where('email', '==', details.email)
    );

    const existingUserSnapshot = await getDocs(existingUserQuery);
    const existingEmailSnapshot = await getDocs(existingEmailQuery);

    if (!existingUserSnapshot.empty || !existingEmailSnapshot.empty) {
        alert("User with this email or username already exists.");
        return false;
    }
    
    const newUser: Omit<User, 'id' | 'password'> = {
        ...details,
        paid: false,
        verified: false,
        isAdmin: false
    };

    try {
      const docRef = await addDoc(collection(db, "users"), newUser);
      const createdUser = { ...newUser, id: docRef.id };
      // Participants are no longer logged in automatically.
      sendRegistrationEmails(createdUser);
      return true;
    } catch (e) {
      console.error("Error adding document: ", e);
      alert("Registration failed. Please try again.");
      return false;
    }
  };

  const togglePaymentStatus = async (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
        const userRef = doc(db, "users", userId);
        await updateDoc(userRef, { paid: !user.paid });
    }
  };

  const toggleVerificationStatus = async (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
        const userRef = doc(db, "users", userId);
        await updateDoc(userRef, { verified: !user.verified });
    }
  };

  const value = { currentUser, users, login, logout, register, togglePaymentStatus, toggleVerificationStatus };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
