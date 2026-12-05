# Auth Module

Lets a person create an account, prove who they are, and reach a page that only signed-in people can see.

## Language

**Visitor**:
Someone using the app who is not signed in.
_Avoid_: Guest, anonymous user

**User**:
A person with an account, identified by their email.
_Avoid_: Account, member, customer

**Credentials**:
The email and password a **User** signs in with.
_Avoid_: Login, login details

**Sign up**:
A **Visitor** creating a **User** from an email, a name and a password. It starts a **Session**, so no **Sign in** is needed afterwards.
_Avoid_: Register, create account

**Sign in**:
A **Visitor** presenting **Credentials** to start a **Session** as a **User**.
_Avoid_: Log in, login, authenticate

**Sign out**:
A **User** ending their current **Session**.
_Avoid_: Log out, logout

**Session**:
The server's record that one browser is signed in as one **User**, from **Sign up** or **Sign in** until **Sign out** or expiry.
_Avoid_: Token, login

**Protected**:
Reachable only with a live **Session**. Everything in the API is protected unless it is marked public.
_Avoid_: Private, secured, guarded

**Application page**:
The **Protected** page a **User** lands on after **Sign up** or **Sign in**, showing the welcome message.
_Avoid_: Dashboard, home, welcome page
