import { Children, ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";

/** Measure the actual container so grids also work inside narrower panels. */
export default function ResponsiveGrid({ children, minCardWidth = 360 }: { children: ReactNode; minCardWidth?: number }) {
  const [width, setWidth] = useState(0);
  const gap = 20;
  const columns = Math.max(1, Math.min(4, Math.floor((width + gap) / (minCardWidth + gap))));
  const cardWidth = width ? Math.max(0, (width - gap * (columns - 1)) / columns) : undefined;
  return <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={styles.grid}>
    {Children.map(children, child => child == null ? null : <View style={{ width: cardWidth ?? "100%", minWidth: 0 }}>{child}</View>)}
  </View>;
}
const styles = StyleSheet.create({ grid: { width: "100%", flexDirection: "row", flexWrap: "wrap", gap: 20, alignItems: "flex-start" } });
