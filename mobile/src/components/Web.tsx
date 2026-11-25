import type { ComponentType, Ref } from 'react'
import { WebView as RNWebView } from 'react-native-webview'

/** Điều khiển cần dùng của WebView. */
export interface WebHandle {
  injectJavaScript: (js: string) => void
}

// Kiểu của react-native-webview với phiên bản React Native mới bị xung đột (thuộc tính thành never), nên khai báo lại gọn
export const WebView = RNWebView as unknown as ComponentType<{ ref?: Ref<WebHandle>; [key: string]: unknown }>
