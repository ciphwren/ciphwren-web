// SPDX-FileCopyrightText: © 2017 EteSync Authors
// SPDX-License-Identifier: AGPL-3.0-only

export const appName = "Ciphwren Web";

// The hosted Ciphwren service
export const hostedServerUrl = "https://api.ciphwren.com/";
export const hostedSignupUrl = "https://app.ciphwren.com/signup";
export const website = "https://www.ciphwren.com/";
export const faq = website + "faq";
export const pricing = website + "pricing";

// The server the login and signup pages use unless another one is entered under "Advanced settings": the hosted
// one, or the one set at build time. Set to "" at build time, there is none and the server has to be entered.
export const defaultServerUrl: string | undefined =
  (import.meta.env.REACT_APP_DEFAULT_API_PATH ?? hostedServerUrl) || undefined;
// Where accounts on the default server are created, when its service has its own signup (its dashboard): the signup
// page then links there unless another server is entered. Defaults to the hosted dashboard for the hosted server;
// set to "" at build time, the signup page always signs up on the server directly.
export const signupUrl: string | undefined =
  (import.meta.env.VITE_SIGNUP_URL ?? (defaultServerUrl === hostedServerUrl ? hostedSignupUrl : undefined)) || undefined;

export const sourceCode = "https://github.com/ciphwren/ciphwren-web";
export const reportIssue = sourceCode + "/issues";
