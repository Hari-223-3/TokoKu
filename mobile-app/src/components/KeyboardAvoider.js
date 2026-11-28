import { useCallback, useRef, useState } from "react";
import { KeyboardAvoidingView, StyleSheet, View } from "react-native";

// Pengganti KeyboardAvoidingView yang dipakai di semua layar berisi kolom teks.
//
// Kenapa perlu: sejak Expo SDK 54 aplikasi Android berjalan "edge-to-edge", sehingga Android tidak lagi
// mengecilkan layar otomatis saat keyboard muncul -> keyboard menutupi kolom teks. Jadi behavior "padding"
// harus dipakai di Android juga, bukan hanya di iOS.
//
// keyboardVerticalOffset = jarak bagian atas komponen ini dari atas layar (header, status bar, notch).
// Nilainya tidak ditulis manual (mis. 90), tapi diukur langsung, supaya tepat di semua perangkat dan layar,
// baik yang punya header maupun tidak.
export default function KeyboardAvoider({ style, children }) {
  const ref = useRef(null);
  const [offset, setOffset] = useState(0);

  const measure = useCallback(() => {
    ref.current?.measureInWindow((_x, y) => {
      if (Number.isFinite(y)) setOffset(Math.max(0, y));
    });
  }, []);

  return (
    <View ref={ref} style={[styles.flex, style]} onLayout={measure} collapsable={false}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={offset}>
        {children}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
