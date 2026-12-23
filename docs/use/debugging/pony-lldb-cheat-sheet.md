# Pony LLDB Cheat Sheet

## Setup

### macOS Setup

```bash
% brew install llvm
% sudo /usr/sbin/DevToolsSecurity --enable
```

## Basics

### Official LLDB tutorial

[http://lldb.llvm.org/tutorial.html](http://lldb.llvm.org/tutorial.html)

### GDB <--> LLDB Rosetta Stone

[http://lldb.llvm.org/lldb-gdb.html](http://lldb.llvm.org/lldb-gdb.html)

### Building an Executable You Can Debug

```bash
% ponyc --debug
```

### Running an Executable

```bash
% lldb EXECUTABLE -- arg1 arg2 arg3 …
% lldb -- EXECUTABLE arg1 arg2 arg3 ...
(lldb) run
```

### Setting Breakpoints

```bash
(lldb) breakpoint set --file foo.c --line 12
(lldb) breakpoint set --name foo
(lldb) b foo.c:12
(lldb) b Main$tag_create_aoo
(lldb) b map.pony:73
```

When using a file name/line combination to set the breakpoint, you can specify any file in the program without having to specify a path to that file, as long as the file name is unambiguous.

### List Breakpoints

```bash
(lldb) breakpoint list
(lldb) b
```

### Backtrace

```bash
(lldb) thread backtrace
(lldb) bt
```

If you would like to limit the size of the backtrace (for example, when you are debugging a case of runaway recursion that blows out the stack and generates a very long backtrace), you can use the `--count` or `-c` option to specify the number of frames to print, starting with the most recent one.

```bash
(lldb) thread backtrace --count 5
(lldb) bt 5
```

### Stepping

```bash
(lldb) thread step-in
(lldb) s
(lldb) sif funToStepInto
(lldb) thread step-over
(lldb) n
(lldb) thread step-out
(lldb) finish
(lldb) thread until LINE
```

### Frame

Select a frame:

```bash
(lldb) frame select NUMBER
(lldb) f NUMBER
```

Show the variables in the current frame:

```bash
(lldb) frame variable
```

Show a specific variable from the current frame:

```bash
(lldb) frame variable VARIABLE
(lldb) p VARIABLE
```

Pointer, array, structure, and cast operation from C can be applied to frame variables.

&variable
: address of a variable

*variable
: dereference a pointer

variable.field
: access a field within a structure

pointer_variable->field
: access a field within a structure pointed to by a pointer

array_pointer[index]
: access an index within an array

(type_t *)variable
: cast variable to a pointer to a type_t

## Examples

### Example: Examining an object

```bash
(lldb) frame variable
(OscMessage *const) this = <variable not available>
(Array_U8_val *) parts = 0x0000000108fcf4c0
(OscString *) oscAddress = <variable not available>
(OscString *) types = 0x00007fff5fbff878
(lldb) frame variable *types
(OscString) *types = {
  _data = 0x0000000108fcf560
}
(lldb) frame variable *types->_data
(String) *types->_data = (_size = 2, _alloc = 3, _ptr = ",f")

(pony_test_TestHelper *) this = 0x0000000110ff5020
(lldb) p this
(pony_test_TestHelper *) $2 = 0x0000000110ff5020
(lldb) p *$2
(pony_test_TestHelper) $3 = {
  _runner = 0x0000000110ff7200
  env = 0x0000000108ffec00
}
(lldb) p $3.env
(Env *) $4 = 0x0000000108ffec00
(lldb) p *$4
(Env) $5 = {
  root = 0x000000010004f3e0
  input = 0x0000000108fd6800
  out = 0x0000000108fff500
  err = 0x0000000108fff600
  args = 0x0000000108fd6400
  _envp = 0x00007fff5fbffa98
  _vars = 0x000000010004f3b0
}
```

Using `p` lets you work from the resulting lldb temporary variables, which can be very convenient when you want to examine an intermediate result.

### Example: Printing A String

Assume you have a Pony String called `x`. You can print the string like this:

```bash
(lldb) p (char *)(x->_ptr)
(char *) $3 = 0x00000001000106f8 "abc"
(lldb)
```

### Example: Printing The Values In An Array Of Numbers

Assume you have an `Array[U64]` called `x` with 6 elements. You can print the values of the values of the elements like this:

```bash
(lldb) p *(long(*)[6])(x->_ptr)
(long [6]) $3 = ([0] = 1, [1] = 2, [2] = 3, [3] = 4, [4] = 5, [5] = 6)
```

You can adjust the type (`long`) to appropriately print the types that correspond to the array values, and adjust the size (`6`) to print more or fewer of the elements.

## Pony Stuff

### Method Name Mangling

> **Future breakage possible!**
>
> While currently necessary for some debugging, you should know that name mangling might change in the future. Do not depend on this remaining static. The information below is accurate as of Pony 0.79.0.

Method names get mangled by the compiler. The general format for the mangling is:

`<package$>type<_typearg1_typearg2>$rcap_methodname_mangling<_p|_v>`

In the above:

`package`
: the name of the package (for methods brought in through use expressions). Each `_` in it is a `$` in the mangled name.

`type`
: the name of the type to which the method belongs

`typearg1, typearg2` …
: the type parameters of the method (for methods that use type parameters)

`rcap`
: the reference capability of the method. Bare functions (declared with `@`) don't have one, so their method name comes right after the `$`.

`methodname`
: the name of the method

`mangling`
: a mangling string encoding the types of each method parameter and the return type. For functions, each parameter contributes a single type character. For behaviors and constructors, each parameter is preceded by a trace-kind character indicating how the ORCA garbage collector traces it. The return type always contributes a single type character with no trace-kind prefix.

`_p`
: a literal `_p` appended when the method is partial (declared with a trailing `?`). This gives partial methods their own mangled name so they don't share one with an otherwise-identical non-partial method. Bare functions (declared with `@`) are the exception: a partial bare function aborts on an error instead of returning an error flag, so it is never marked.

`_v`
: a literal `_v` appended when a bare function returns a value. A bare function that returns `None` doesn't have it.

**Type characters:**

Type | Mangling
---|---
`object` | o
`Bool`   | b
`I8` | c
`I16` | s
`I32` | i
`I64` | w
`I128` | q
`ILong` | l
`ISize` | z
`U8` | C
`U16` | S
`U32` | I
`U64` | W
`U128` | Q
`ULong` | L
`USize` | Z
`F32` | f
`F64` | d

**Trace-kind characters (behaviors and constructors only):**

Trace Kind | Character | Applies to
---|---|---
mutable | m | iso, trn, ref, box parameters
immutable | a | val parameters
opaque | t | tag parameters, actor parameters
primitive | p | primitive parameters
unknown | x | fallback for unrecognized type kinds

Compound types (unions, intersections, tuples) don't produce a single trace-kind character. Each element is expanded recursively, so a tuple parameter `(B iso, B iso)` produces trace-kind `mm` (one `m` per element), while `(B val, B val)` produces `aa`.

For example, a behavior `be foo(s: String iso)` on type `Bar` would mangle to `Bar$tag_foo_moo` — the `m` is the trace-kind (mutable, for `iso`) and the `o` is the type (object). A function `fun ref bar(s: String iso): None` on the same type would mangle to `Bar$ref_bar_oo` — no trace-kind prefix, just the type characters for the parameter and return type. The partial version `fun ref bar(s: String iso): None ?` would mangle to `Bar$ref_bar_oo_p` — the same name plus the `_p` partial marker.

These rules can be used to determine the name of function in order to specify that you would like to place a breakpoint on it. You can also type `b <characters><tab>` to see a tab-complete list of all the available functions that start with `<characters>`. To set a breakpoint on a function:

```bash
(lldb) breakpoint set --name Bar$tag_foo_moo
(lldb) b Bar$tag_foo_moo
```

You can type the name as it is at the `(lldb)` prompt. In a shell, put single quotes around it. Otherwise the shell replaces `$tag_foo_moo` with the value of a variable:

```bash
% lldb -o 'b Bar$tag_foo_moo' EXECUTABLE
```

### Calling Methods

As of April 5, 2017, [issue #1813](https://github.com/ponylang/ponyc/issues/1813) is preventing this from working.

### Behaviors and Messages

Each behavior has an associated send method (`<mangled_behavior_function_name>__send`) that is used to send a message to the receiver to trigger that behavior. Each actor has a dispatch method (`<actor>$Dispatch`) that translates messages into calls to the appropriate functions in the receiver.
