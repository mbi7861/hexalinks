/**
 * WebMCP declarative form attributes (W3C Community Group draft,
 * https://github.com/webmachinelearning/webmcp): they expose a form to
 * browser agents as a tool. React passes them through to the DOM as-is.
 */
import "react";

// The type parameter must match React's own declarations to merge with them.
/* eslint-disable @typescript-eslint/no-unused-vars */

declare module "react" {
  interface FormHTMLAttributes<T> {
    toolname?: string;
    tooldescription?: string;
  }
  interface InputHTMLAttributes<T> {
    toolparamtitle?: string;
    toolparamdescription?: string;
  }
  interface TextareaHTMLAttributes<T> {
    toolparamtitle?: string;
    toolparamdescription?: string;
  }
}
