import { useState } from "react";
import { FlatList, StyleProp, View, ViewStyle } from "react-native";
import Animated, {
  FadeOutLeft,
  LayoutAnimationConfig,
  LinearTransition,
} from "react-native-reanimated";

import { listRemoveDuration } from "@/utils/constants/components";

interface CustomFlatListProps<T> {
  data: T[];
  rowsOfListItemsOnScreen: number;
  wrapperStyles: StyleProp<ViewStyle>;
  renderItem: ({ item }: { item: T }) => React.JSX.Element;
  listItemStyles?: StyleProp<ViewStyle>;
  columnWrapperStyle?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  numColumns?: number;
  verticalSpacingOffset?: number;
  minItemHeight?: number;
  animatesRemoval?: boolean;
}

const itemExit = FadeOutLeft.duration(listRemoveDuration);
const itemMove = LinearTransition.duration(listRemoveDuration);

/**
 * Component that renders a list of items in a grid or list layout.
 *
 * @param {*} data - array of data items to be displayed in the list
 * @param {*} rowsOfListItemsOnScreen - number of rows of list items visible on the screen
 * @param {*} wrapperStyles - styles applied to the wrapper View of the FlatList
 * @param {*} renderItem - function that returns a JSX element for rendering a single item from the data array
 * @param listItemStyles - styles applied to each list item container
 * @param columnWrapperStyle - styles applied to the FlatList's  columnWrapperStyle prop
 * @param contentContainerStyle - styles applied to the FlatList's contentContainerStyle prop
 * @param numColumns - number of columns to display in the FlatList. Defaults to 1 (single-column list)
 * @param verticalSpacingOffset - vertical spacing (in pixels) to adjust the height offset of each list item (ignore except when you use spacing between your items)
 * @param minItemHeight - items do not get lower than this, fewer rows fit on short screens then
 * @param animatesRemoval - a removed item fades out and the others close the gap. Only for single-column lists
 *
 * @returns a JSX element that renders a list of items with the specified styles and layout properties
 *
 * @example
 *
 * <CustomFlatList
 *  data={listOfData}
 *  rowsOfListItemsOnScreen={5}
 *  wrapperStyles={styles.wrapperStyles}
 *  listItemStyles={styles.listItemStyles}
 *  verticalSpacingOffset={16}
 *  columnWrapperStyle={styles.columnWrapperStyle}
 *  contentContainerStyle={styles.contentContainerStyle}
 *  numColumns={2}
 *  renderItem={(item) => (
 *      <CustomItem
 *          itemId={item.itemId}
 *          title={item.title}
 *          description={item.description}
 *      />
 *  )}
 * ></CustomFlatList>
 */

function CustomFlatList<T>({
  data,
  rowsOfListItemsOnScreen,
  wrapperStyles,
  renderItem,
  listItemStyles,
  columnWrapperStyle,
  contentContainerStyle,
  numColumns = 1,
  verticalSpacingOffset = 0,
  minItemHeight = 0,
  animatesRemoval = false,
}: CustomFlatListProps<T>) {
  const [flatListHeight, setFlatListHeight] = useState(0);

  const getItemHeight = () =>
    Math.max(
      flatListHeight * (1 / rowsOfListItemsOnScreen) - verticalSpacingOffset,
      minItemHeight
    );

  const Item = animatesRemoval ? Animated.View : View;

  const listProps = {
    alwaysBounceVertical: false,
    showsVerticalScrollIndicator: false,
    numColumns,
    contentContainerStyle,
    columnWrapperStyle,
    renderItem: ({ item }: { item: T }) => (
      <Item
        {...(animatesRemoval && { exiting: itemExit })}
        style={[{ height: getItemHeight() }, listItemStyles]}
      >
        {renderItem({ item })}
      </Item>
    ),
  };

  return (
    <View
      style={wrapperStyles}
      onLayout={(event) => {
        const { height } = event.nativeEvent.layout;
        setFlatListHeight(height);
      }}
    >
      {animatesRemoval ? (
        // Without the config, all items would fade out when the screen is closed
        <LayoutAnimationConfig skipExiting>
          <Animated.FlatList
            {...listProps}
            // The items would grow visibly if they were there before the height is known
            data={flatListHeight > 0 ? data : []}
            itemLayoutAnimation={itemMove}
          />
        </LayoutAnimationConfig>
      ) : (
        <FlatList
          key={numColumns} // The number of columns cannot change in a FlatList
          data={data}
          {...listProps}
        />
      )}
    </View>
  );
}

export { CustomFlatList };
