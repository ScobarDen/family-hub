import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";

export function RadioGroup<Value>(props: RadioGroupPrimitive.Props<Value>) {
  return <RadioGroupPrimitive data-slot="radio-group" {...props} />;
}
