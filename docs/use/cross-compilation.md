# Cross-Compilation

Cross-compilation is building a program on one platform that runs on a different one. You compile on your x86-64 Linux workstation, and the resulting binary runs on a RISC-V board or an ARM device. The compiler does all the work on your machine; the target hardware only needs to run the result.

ponyc has built-in support for cross-compiling to Linux targets. The compiler embeds the [LLD](https://lld.llvm.org/) linker, which it uses for all Linux linking — both native and cross-compilation. You don't need an external cross-linker installed. For cross-compilation, you still need a few things from the target platform (its C library and runtime objects), but ponyc handles the linking itself.

## How It Works

ponyc uses its embedded LLD linker for all Linux targets, both native and cross-compilation. There's nothing to enable. Linking happens in-process, with no external linker involved.

## What You Need

Cross-compiling a Pony program requires three things:

- **A ponyc with embedded LLD.** Any ponyc built from source since the LLD integration or installed via ponyup from a nightly release as of March 8, 2026 has this.

- **A cross-compiled Pony runtime.** The Pony runtime library (`libponyrt`) and CRT objects must be compiled for the target architecture. These are not yet included in ponyc distributions, so you currently need to build them from the ponyc source tree. We plan to include pre-built cross-compiled runtimes in future ponyc releases ([ponylang/ponyc#4968](https://github.com/ponylang/ponyc/issues/4968)) to eliminate this step.

- **A target sysroot.** This is a directory containing the target platform's C library (libc), CRT startup objects (`crt1.o`, `crti.o`, `crtn.o`), and system libraries. Installing a cross-compiler package for your target typically provides this.

## Building the Cross-Compiled Runtime

Until pre-built runtimes ship with ponyc releases, you need to build the runtime from the ponyc source. This needs the LLVM libraries built, but not a full native ponyc — you compile your program with your host `ponyc` (a ponyup install or a from-source build, as covered in [What You Need](cross-compilation.md#what-you-need) above).

```bash
git clone https://github.com/ponylang/ponyc.git
cd ponyc
cmake -DJOBS=8 -P lib/build-libs.cmake
```

Then build the cross-compiled runtime for your target. There's no preset for cross-builds, so configure a target-specific build directory directly, then build only the `libponyrt` and `crt_objects` targets:

```bash
cmake -B build/<arch>/build_release -S . \
  -DCMAKE_CROSSCOMPILING=true -DCMAKE_SYSTEM_NAME=Linux \
  -DCMAKE_SYSTEM_PROCESSOR=<arch> \
  -DCMAKE_C_COMPILER=<cross-compiler> -DCMAKE_CXX_COMPILER=<cross-c++> \
  -DPONY_CROSS_LIBPONYRT=true -DCMAKE_BUILD_TYPE=release \
  -DCMAKE_C_FLAGS="<target-cflags>" -DCMAKE_CXX_FLAGS="<target-cflags>" \
  -DPONY_ARCH=<arch> -DLL_FLAGS="<target-llc-flags>"
cmake --build build/<arch>/build_release --config release --target libponyrt crt_objects
```

The build tree goes in `build/<arch>/build_release` and the compiled runtime in `build/<arch>/release` (for example, `build/rv64gc/release/`). To compile a program, run your host `ponyc` with `PONYPATH` pointed at that output directory.

See the target-specific guides below for the exact commands for each supported target.

For full source build prerequisites, see [Building ponyc from Source](../contribute/compiler/building-ponyc-from-source.md).

## Compiler Flags

These flags control cross-compilation. Most are "rarely needed" in normal use, but essential when targeting a different platform.

| Flag | Description |
|------|-------------|
| `--triple` | Target triple (e.g., `riscv64-unknown-linux-gnu`). Defaults to the host. |
| `--cpu` | Target CPU (e.g., `generic-rv64`, `cortex-a9`). Defaults to the host CPU. |
| `--features` | CPU features to enable or disable (e.g., `+m,+a,+f,+d,+c`). |
| `--abi` | Target ABI (e.g., `lp64d`). Defaults to the host ABI. |
| `--link-arch` | Linking architecture (e.g., `rv64gc`, `armv7-a`). |
| `--sysroot` | Path to the target system root. Auto-detected from common cross-toolchain locations if not specified. |

The `--sysroot` flag tells ponyc where to find the target's libc CRT objects and system libraries. If you don't specify it, ponyc searches these locations in order:

1. `/usr/<system-triple>/`
2. `/usr/local/<system-triple>/`
3. `/usr/<system-triple>/libc/`
4. `/usr/local/<system-triple>/libc/`

If auto-detection fails, ponyc tells you which paths it searched and asks you to specify `--sysroot` explicitly.

## Supported Targets

These targets have step-by-step setup guides:

- [RISC-V 64-bit Linux (glibc)](cross-compilation/riscv64-linux.md)
- [ARM Linux (glibc, soft-float)](cross-compilation/arm-linux.md)
- [ARM Linux (glibc, hard-float)](cross-compilation/armhf-linux.md)

ponyc's CI tests RISC-V 64-bit Linux. It tests no other cross-compilation target. 32-bit ARM is a best-effort target: CI doesn't test it, but we build and test it periodically on real hardware. Other Linux targets may work with the appropriate triple, sysroot, and runtime build.

## Verifying with QEMU

If you don't have the target hardware handy, [QEMU](https://www.qemu.org/) user-mode emulation lets you run cross-compiled binaries on your host machine. Each target guide includes QEMU verification instructions. QEMU is also how ponyc's own CI tests cross-compiled binaries.
