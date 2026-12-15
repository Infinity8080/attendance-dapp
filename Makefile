FOUNDRY_BIN := $(HOME)/.config/.foundry/bin
export PATH := $(FOUNDRY_BIN):$(PATH)

RPC := http://127.0.0.1:8545

.PHONY: help install build test chain demo deploy dev sync fmt clean

help:
	@echo "Attendance Ledger"
	@echo ""
	@echo "  make install   install Foundry deps and web deps"
	@echo "  make chain     start the local Anvil node (terminal 1)"
	@echo "  make demo      deploy the contract and seed demo data (terminal 2)"
	@echo "  make dev       start the Next.js app (terminal 2)"
	@echo "  make test      run the Foundry test suite"
	@echo "  make fmt       format the contracts"
	@echo "  make clean     remove build output"

install:
	git submodule update --init --recursive
	cd contracts && forge build
	cd web && pnpm install

build:
	cd contracts && forge build

test:
	cd contracts && forge test -vv

fmt:
	cd contracts && forge fmt

chain:
	cd contracts && anvil --host 127.0.0.1 --port 8545 --chain-id 31337

demo:
	cd contracts && forge script script/Seed.s.sol:Seed --rpc-url $(RPC) --broadcast
	node scripts/sync.mjs

deploy:
	cd contracts && forge script script/Deploy.s.sol:Deploy --rpc-url $(RPC) --broadcast
	node scripts/sync.mjs

sync:
	node scripts/sync.mjs

dev:
	cd web && pnpm dev

clean:
	cd contracts && forge clean
	rm -rf web/.next
